"use client";

import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pilihan } from "@/components/Pilihan";

type Subtitle = { bahasa: string; label: string; src: string };
type Props = { judul: string; src: string; subtitle: Subtitle[] };

const jam = (detik: number) => {
  if (!Number.isFinite(detik)) return "0:00";
  const [j, m, d] = [Math.floor(detik / 3600), Math.floor(detik / 60) % 60, Math.floor(detik) % 60];
  return `${j ? `${j}:` : ""}${j ? String(m).padStart(2, "0") : m}:${String(d).padStart(2, "0")}`;
};

export function Pemutar({ judul, src, subtitle }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hls = useRef<import("hls.js").default | null>(null);
  const [main, setMain] = useState(false);
  const [waktu, setWaktu] = useState(0);
  const [durasi, setDurasi] = useState(0);
  const [volume, setVolume] = useState(1);
  const [bisu, setBisu] = useState(false);
  const [kualitas, setKualitas] = useState<number[]>([]);
  const [pilihan, setPilihan] = useState(-1);
  const [sub, setSub] = useState(-1);
  const [penuh, setPenuh] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const henti = useCallback((pesan: string) => {
    hls.current?.destroy();
    hls.current = null;
    const v = video.current;
    if (v) {
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    setGalat(pesan);
  }, []);

  useEffect(() => {
    let batal = false;
    const v = video.current!;
    (async () => {
      const { default: Hls } = await import("hls.js");
      if (batal) return;
      if (Hls.isSupported()) {
        const h = new Hls({ maxBufferLength: 30 });
        hls.current = h;
        h.on(Hls.Events.MANIFEST_PARSED, () => {
          setKualitas(h.levels.map((l) => l.height));
          // Pengguna sudah menekan "Tonton sekarang", jadi coba langsung putar.
          v.play().catch(() => {});
        });
        h.on(Hls.Events.ERROR, (_, data) => {
          if (data.response?.code === 403 || data.response?.code === 451) henti("Pemutaran dihentikan. Video tidak lagi tersedia atau tautan sudah kedaluwarsa.");
          else if (data.fatal) henti("Video gagal dimuat.");
        });
        h.loadSource(src);
        h.attachMedia(v);
      } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
        v.src = src;
        v.play().catch(() => {});
      } else {
        setGalat("Browser ini tidak bisa memutar video.");
      }
    })();

    // Cek berkala: video yang diturunkan berhenti walau sebagian sudah ter-buffer.
    const cek = setInterval(async () => {
      const res = await fetch(src, { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (res && (res.status === 403 || res.status === 451)) {
        clearInterval(cek);
        henti("Pemutaran dihentikan. Video tidak lagi tersedia atau tautan sudah kedaluwarsa.");
      }
    }, 10_000);

    return () => {
      batal = true;
      clearInterval(cek);
      hls.current?.destroy();
      hls.current = null;
    };
  }, [src, henti]);

  const putar = useCallback(() => {
    const v = video.current!;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);
  const lompat = useCallback((detik: number) => {
    const v = video.current!;
    v.currentTime = Math.min(Math.max(v.currentTime + detik, 0), v.duration || 0);
  }, []);
  const aturVolume = useCallback((nilai: number) => {
    const v = video.current!;
    v.volume = Math.min(Math.max(nilai, 0), 1);
    v.muted = v.volume === 0;
  }, []);
  const layarPenuh = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if ("requestFullscreen" in wadah.current!) (wadah.current as HTMLDivElement).requestFullscreen();
    // iPhone hanya mendukung layar penuh pada elemen video.
    else (video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
  }, []);

  const pilihSubtitle = useCallback((i: number) => {
    Array.from(video.current!.textTracks).forEach((t, n) => (t.mode = n === i ? "showing" : "disabled"));
    setSub(i);
  }, []);

  useEffect(() => {
    const ubah = () => setPenuh(!!document.fullscreenElement);
    const tombol = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || t.closest("select, textarea, input:not([type=range]), nav, [popover]")) return;
      // Spasi pada tombol atau tautan sudah punya arti sendiri.
      if (e.key === " " && t.closest("button, a")) return;
      const aksi: Record<string, () => void> = {
        " ": putar,
        ArrowLeft: () => lompat(-10),
        ArrowRight: () => lompat(10),
        ArrowUp: () => aturVolume(video.current!.volume + 0.1),
        ArrowDown: () => aturVolume(video.current!.volume - 0.1),
        m: () => (video.current!.muted = !video.current!.muted),
        f: layarPenuh,
        c: () => subtitle.length && pilihSubtitle(sub + 1 >= subtitle.length ? -1 : sub + 1),
      };
      const jalankan = aksi[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!jalankan) return;
      e.preventDefault();
      jalankan();
    };
    document.addEventListener("fullscreenchange", ubah);
    window.addEventListener("keydown", tombol);
    return () => {
      document.removeEventListener("fullscreenchange", ubah);
      window.removeEventListener("keydown", tombol);
    };
  }, [putar, lompat, aturVolume, layarPenuh, pilihSubtitle, sub, subtitle.length]);

  const ikon = "grid size-11 shrink-0 cursor-pointer place-content-center rounded-kartu hover:bg-aktif";

  return (
    <div ref={wadah} data-polos className={`flex w-full flex-col overflow-hidden bg-black ${penuh ? "justify-center" : "max-w-6xl rounded-kartu"}`}>
      <div className={`relative min-h-0 ${penuh ? "flex-1" : ""}`}>
        <video
          ref={video}
          playsInline
          aria-label={judul}
          onClick={putar}
          onPlay={() => setMain(true)}
          onPause={() => setMain(false)}
          onTimeUpdate={(e) => setWaktu(e.currentTarget.currentTime)}
          onDurationChange={(e) => setDurasi(e.currentTarget.duration)}
          onVolumeChange={(e) => {
            setVolume(e.currentTarget.volume);
            setBisu(e.currentTarget.muted);
          }}
          className={`w-full ${penuh ? "max-h-[calc(100dvh-7rem)]" : "aspect-video"}`}
        >
          {subtitle.map((s) => (
            <track key={s.bahasa} kind="subtitles" srcLang={s.bahasa} label={s.label} src={s.src} />
          ))}
        </video>
        {galat && (
          <div role="alert" className="absolute inset-0 grid place-content-center gap-3 bg-latar p-4 text-center">
            <p>{galat}</p>
            <button type="button" onClick={() => location.reload()} className="mx-auto cursor-pointer rounded-kartu bg-tombol px-5 py-2 text-aksi">
              Muat ulang
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1 bg-tint p-2">
        <input
          type="range"
          aria-label="Geser posisi"
          aria-valuetext={`${jam(waktu)} dari ${jam(durasi)}`}
          min={0}
          max={durasi || 0}
          step={0.1}
          value={waktu}
          onChange={(e) => {
            video.current!.currentTime = Number(e.target.value);
          }}
          className="w-full cursor-pointer accent-aksen"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={putar} aria-label={main ? "Jeda" : "Putar"} className={ikon}>
            {main ? <Pause aria-hidden size={22} /> : <Play aria-hidden size={22} />}
          </button>
          <button type="button" onClick={() => (video.current!.muted = !bisu)} aria-label={bisu ? "Nyalakan suara" : "Bisukan"} className={ikon}>
            {bisu ? <VolumeX aria-hidden size={22} /> : <Volume2 aria-hidden size={22} />}
          </button>
          <input type="range" aria-label="Volume" min={0} max={1} step={0.05} value={bisu ? 0 : volume} onChange={(e) => aturVolume(Number(e.target.value))} className="w-20 cursor-pointer accent-aksen" />
          <span className="text-sm text-teks-2 tabular-nums">
            {jam(waktu)} / {jam(durasi)}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {kualitas.length > 0 && (
              <Pilihan
                label="Kualitas"
                pudar
                nilai={String(pilihan)}
                opsi={[["-1", "Otomatis"], ...kualitas.map((t, i) => [String(i), `${t}p`] as const)]}
                onUbah={(v) => {
                  setPilihan(Number(v));
                  if (hls.current) hls.current.currentLevel = Number(v);
                }}
              />
            )}
            {subtitle.length > 0 && (
              <Pilihan
                label="Subtitle"
                pudar
                nilai={String(sub)}
                opsi={[["-1", "Mati"], ...subtitle.map((x, i) => [String(i), x.label] as const)]}
                onUbah={(v) => pilihSubtitle(Number(v))}
              />
            )}
            <button type="button" onClick={layarPenuh} aria-label={penuh ? "Keluar dari layar penuh" : "Layar penuh"} className={ikon}>
              {penuh ? <Minimize aria-hidden size={22} /> : <Maximize aria-hidden size={22} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
