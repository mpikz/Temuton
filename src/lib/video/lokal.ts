import "server-only";
import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { JALUR_MEDIA, UUID } from "./jalur";
import type { PenyimpananVideo } from "./penyimpanan";

const akar = () => path.resolve(/* turbopackIgnore: true */ process.env.VIDEO_DIR || ".data/video");

function folder(videoId: string) {
  if (!UUID.test(videoId)) throw new Error("ID video tidak sah.");
  return path.join(akar(), videoId);
}

function jalankan(perintah: string, argumen: string[]) {
  return new Promise<string>((selesai, gagal) => {
    const p = spawn(perintah, argumen, { windowsHide: true });
    let keluaran = "";
    let galat = "";
    p.stdout.on("data", (d) => (keluaran += d));
    p.stderr.on("data", (d) => (galat = (galat + d).slice(-2000)));
    p.on("error", () => gagal(new Error(`${perintah} tidak bisa dijalankan. Pasang ffmpeg atau atur FFMPEG_PATH.`)));
    p.on("close", (kode) => (kode === 0 ? selesai(keluaran) : gagal(new Error(galat.trim().split("\n").pop()))));
  });
}

const KUALITAS = [
  { tinggi: 360, bitrate: 900 },
  { tinggi: 720, bitrate: 2800 },
  { tinggi: 1080, bitrate: 5000 },
];

const TIPE: Record<string, string> = { ".m3u8": "application/vnd.apple.mpegurl", ".ts": "video/mp2t", ".vtt": "text/vtt; charset=utf-8" };

export const penyimpananLokal: PenyimpananVideo = {
  async simpanSumber(videoId, isi, maksByte) {
    const dir = folder(videoId);
    await mkdir(dir, { recursive: true });
    let total = 0;
    const batas = new Transform({
      transform(potong, _, lanjut) {
        total += potong.length;
        lanjut(total > maksByte ? new Error("Berkas terlalu besar.") : null, potong);
      },
    });
    const sementara = path.join(dir, "sumber.unggah");
    try {
      await pipeline(Readable.fromWeb(isi as import("node:stream/web").ReadableStream), batas, createWriteStream(sementara));
      await rename(sementara, path.join(dir, "sumber"));
    } finally {
      await rm(sementara, { force: true });
    }
  },

  async proses(videoId) {
    const dir = folder(videoId);
    const sumber = path.join(dir, "sumber");
    const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
    const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
    // Hanya protokol berkas, agar unggahan tidak bisa menyuruh ffmpeg mengambil alamat lain.
    const aman = ["-protocol_whitelist", "file"];
    const info = JSON.parse(
      await jalankan(ffprobe, [...aman, "-v", "error", "-show_entries", "format=format_name:stream=codec_type,width,height", "-of", "json", sumber]),
    ) as { format: { format_name: string }; streams: { codec_type: string; width?: number; height?: number }[] };
    // Daftar putar (HLS, concat) ditolak karena bisa merujuk berkas lain di server.
    if (!/mp4|matroska|webm/.test(info.format.format_name)) throw new Error("Format harus MP4, MOV, MKV, atau WebM.");
    const video = info.streams.find((s) => s.codec_type === "video");
    if (!video?.width || !video.height) throw new Error("Berkas tidak berisi video.");

    let pilihan = KUALITAS.filter((k) => k.tinggi <= video.height!);
    if (!pilihan.length) pilihan = [{ tinggi: video.height - (video.height % 2), bitrate: 700 }];

    const hasil = path.join(dir, "hls.baru");
    await rm(hasil, { recursive: true, force: true });
    const master = ["#EXTM3U", "#EXT-X-VERSION:3"];
    for (const { tinggi, bitrate } of pilihan) {
      const nama = `${String(tinggi).padStart(3, "0")}p`;
      const lebar = Math.round((video.width * tinggi) / video.height / 2) * 2;
      await mkdir(path.join(hasil, nama), { recursive: true });
      await jalankan(ffmpeg, [
        ...aman, "-v", "error", "-y", "-i", sumber,
        "-map", "0:v:0", "-map", "0:a:0?",
        "-vf", `scale=${lebar}:${tinggi}`,
        "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
        "-b:v", `${bitrate}k`, "-maxrate", `${Math.round(bitrate * 1.1)}k`, "-bufsize", `${bitrate * 2}k`,
        "-force_key_frames", "expr:gte(t,n_forced*6)",
        "-c:a", "aac", "-b:a", "128k", "-ac", "2",
        "-hls_time", "6", "-hls_playlist_type", "vod",
        "-hls_segment_filename", path.join(hasil, nama, "seg_%05d.ts"),
        path.join(hasil, nama, "index.m3u8"),
      ]);
      master.push(`#EXT-X-STREAM-INF:BANDWIDTH=${(bitrate + 128) * 1100},RESOLUTION=${lebar}x${tinggi}`, `${nama}/index.m3u8`);
    }
    await writeFile(path.join(hasil, "master.m3u8"), master.join("\n") + "\n");
    await rm(path.join(dir, "hls"), { recursive: true, force: true });
    await rename(hasil, path.join(dir, "hls"));
  },

  async simpanSubtitle(videoId, bahasa, isi) {
    if (!/^[a-z]{2,3}$/.test(bahasa)) throw new Error("Kode bahasa tidak sah.");
    const dir = path.join(folder(videoId), "sub");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${bahasa}.vtt`), isi, "utf8");
  },

  async buka(videoId, jalur) {
    if (!JALUR_MEDIA.test(jalur)) return null;
    const berkas = path.join(folder(videoId), jalur.startsWith("sub/") ? "" : "hls", jalur);
    const info = await stat(berkas).catch(() => null);
    if (!info?.isFile()) return null;
    return {
      isi: Readable.toWeb(createReadStream(berkas)) as ReadableStream<Uint8Array>,
      ukuran: info.size,
      tipe: TIPE[path.extname(berkas)],
    };
  },
};
