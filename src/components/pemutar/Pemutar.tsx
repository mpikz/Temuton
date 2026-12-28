"use client";

import { ChevronLeft, Cloud, Maximize, Minimize, Pause, Play, RotateCw, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pilihan } from "@/components/Pilihan";

export type Subtitle = { bahasa: string; label: string; src: string };
export type NavigasiEpisode = {
  sebelumnya?: string;
  berikutnya?: string;
  daftar?: { id: string; label: string; aktif: boolean }[];
};

type Props = {
  judul: string;
  subjudul?: string;
  logo?: string | null;
  backdrop?: string | null;
  genre?: string[];
  tautanBalik: string;
  src?: string;
  streamApi?: string;
  subtitle: Subtitle[];
  navigasiEpisode?: NavigasiEpisode;
};

type Fase = "menghubungkan" | "memuat" | "buffering" | "siap" | "galat";

type ResponsStream = {
  sid?: string;
  title?: string | null;
  imdb_id?: string | null;
  file_name?: string | null;
  master?: string;
  streams?: { index: number; variants?: { resolution?: string | null }[] }[];
  galat?: string;
  error?: string;
};

const jam = (detik: number) => {
  if (!Number.isFinite(detik)) return "0:00";
  const [j, m, d] = [Math.floor(detik / 3600), Math.floor(detik / 60) % 60, Math.floor(detik) % 60];
  return `${j ? `${j}:` : ""}${j ? String(m).padStart(2, "0") : m}:${String(d).padStart(2, "0")}`;
};

const labelResolusi = (tinggi: number): string => {
  if (tinggi >= 2160) return "4K";
  if (tinggi >= 1440) return "2K";
  if (tinggi > 0) return `${tinggi}p`;
  return "HD";
};

function ekstrakTinggi(data: ResponsStream): number {
  let maks = 0;
  for (const s of data.streams ?? []) {
    for (const v of s.variants ?? []) {
      const m = v.resolution?.match(/(\d+)\s*x\s*(\d+)/i);
      const h = m ? Number(m[2]) : Number(v.resolution?.replace(/\D/g, "") || 0);
      if (h > maks) maks = h;
    }
  }
  return maks;
}

export function Pemutar({
  judul,
  subjudul,
  logo,
  backdrop,
  genre = [],
  tautanBalik,
  src: srcAwal,
  streamApi,
  subtitle,
  navigasiEpisode,
}: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hls = useRef<import("hls.js").default | null>(null);
  const pengaturSembunyi = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [fase, setFase] = useState<Fase>(srcAwal ? "memuat" : "menghubungkan");
  const [progres, setProgres] = useState(srcAwal ? 45 : 16);
  const [srcAktif, setSrcAktif] = useState<string | null>(srcAwal ?? null);
  const [judulAktif, setJudulAktif] = useState(judul);
  const [infoStream, setInfoStream] = useState<string | null>(null);
  const [labelKualitas, setLabelKualitas] = useState("HD");
  const [percobaan, setPercobaan] = useState(0);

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
  const [panelSumber, setPanelSumber] = useState(false);
  const [kontrolTampak, setKontrolTampak] = useState(true);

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
    setFase("galat");
  }, []);

  const ulangi = useCallback(() => {
    setPanelSumber(false);
    setGalat(null);
    setKualitas([]);
    setPilihan(-1);
    setSrcAktif(srcAwal ?? null);
    setFase(srcAwal ? "memuat" : "menghubungkan");
    setProgres(srcAwal ? 45 : 16);
    setPercobaan((n) => n + 1);
  }, [srcAwal]);

  // Animasi halus bilah progres selama proses menghubungkan dan memuat.
  useEffect(() => {
    if (fase === "siap" || fase === "galat") return;
    const batas = fase === "menghubungkan" ? 52 : fase === "memuat" ? 80 : 94;
    const timer = setInterval(() => {
      setProgres((p) => (p >= batas ? p : Math.min(batas, p + Math.max(0.6, (batas - p) * 0.08))));
    }, 220);
    return () => clearInterval(timer);
  }, [fase]);

  // Tahap 1: siapkan sesi stream dari API (jika pakai streamApi).
  useEffect(() => {
    if (!streamApi || srcAwal) return;
    const ac = new AbortController();
    setFase("menghubungkan");
    setGalat(null);
    setSrcAktif(null);

    (async () => {
      try {
        const res = await fetch(streamApi, { cache: "no-store", signal: ac.signal });
        const data = (await res.json().catch(() => null)) as ResponsStream | null;
        if (ac.signal.aborted) return;
        if (!res.ok || !data?.master) {
          throw new Error(data?.galat || data?.error || `Stream gagal disiapkan (HTTP ${res.status}).`);
        }
        if (data.title && /^((Film|Serial)\s+\d+)$/i.test(judul)) setJudulAktif(data.title);
        const info = [data.file_name, data.imdb_id].filter(Boolean).join(" • ");
        if (info) setInfoStream(info);
        const maks = ekstrakTinggi(data);
        if (maks > 0) setLabelKualitas(labelResolusi(maks));
        setProgres((p) => Math.max(p, 58));
        setFase("memuat");
        setSrcAktif(data.master);
      } catch (e) {
        if (ac.signal.aborted) return;
        henti(e instanceof Error ? e.message : "Stream gagal disiapkan.");
      }
    })();

    return () => ac.abort();
  }, [streamApi, srcAwal, judul, percobaan, henti]);

  // Tahap 2: muat stream HLS ke elemen video.
  useEffect(() => {
    if (!srcAktif) return;
    let batal = false;
    const v = video.current!;
    (async () => {
      const { default: Hls } = await import("hls.js");
      if (batal) return;
      if (Hls.isSupported()) {
        const h = new Hls({ maxBufferLength: 30 });
        hls.current = h;
        h.on(Hls.Events.MANIFEST_PARSED, () => {
          const daftar = h.levels.map((l) => l.height);
          setKualitas(daftar);
          const maks = daftar.length ? Math.max(...daftar) : 0;
          if (maks > 0) setLabelKualitas(labelResolusi(maks));
          setProgres((p) => Math.max(p, 84));
          setFase("buffering");
          v.play().catch(() => {});
        });
        h.on(Hls.Events.ERROR, (_, data) => {
          if (data.response?.code === 403 || data.response?.code === 451) {
            henti("Pemutaran dihentikan. Video tidak lagi tersedia atau tautan sudah kedaluwarsa.");
          } else if (data.fatal) {
            henti("Video gagal dimuat.");
          }
        });
        h.loadSource(srcAktif);
        h.attachMedia(v);
      } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
        setProgres((p) => Math.max(p, 82));
        setFase("buffering");
        v.src = srcAktif;
        v.play().catch(() => {});
      } else {
        henti("Browser ini tidak bisa memutar video.");
      }
    })();

    const cek = setInterval(async () => {
      const res = await fetch(srcAktif, { method: "HEAD", cache: "no-store" }).catch(() => null);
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
  }, [srcAktif, percobaan, henti]);

  const tandaiAktivitas = useCallback(() => {
    setKontrolTampak(true);
    if (pengaturSembunyi.current) clearTimeout(pengaturSembunyi.current);
    pengaturSembunyi.current = setTimeout(() => {
      if (video.current && !video.current.paused) setKontrolTampak(false);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (pengaturSembunyi.current) clearTimeout(pengaturSembunyi.current);
    };
  }, []);

  const putar = useCallback(() => {
    const v = video.current!;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
    tandaiAktivitas();
  }, [tandaiAktivitas]);

  const lompat = useCallback(
    (detik: number) => {
      const v = video.current!;
      v.currentTime = Math.min(Math.max(v.currentTime + detik, 0), v.duration || 0);
      tandaiAktivitas();
    },
    [tandaiAktivitas],
  );

  const aturVolume = useCallback(
    (nilai: number) => {
      const v = video.current!;
      v.volume = Math.min(Math.max(nilai, 0), 1);
      v.muted = v.volume === 0;
      tandaiAktivitas();
    },
    [tandaiAktivitas],
  );

  const layarPenuh = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if ("requestFullscreen" in wadah.current!) (wadah.current as HTMLDivElement).requestFullscreen();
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

  const sedangMemuat = fase === "menghubungkan" || fase === "memuat" || fase === "buffering";
  const teksStatus = useMemo(() => {
    if (fase === "menghubungkan") return `CONNECTING TO TEMUTON | ${labelKualitas}`;
    if (fase === "memuat") return `LOADING STREAM | ${labelKualitas}`;
    return `BUFFERING STREAM | ${labelKualitas}`;
  }, [fase, labelKualitas]);

  const tampilkanBar = sedangMemuat || fase === "galat" || panelSumber || !main || kontrolTampak;
  const ikon = "grid size-10 shrink-0 cursor-pointer place-content-center rounded-kartu text-white/90 hover:bg-white/15 hover:text-white";

  return (
    <div
      ref={wadah}
      data-polos
      onPointerMove={tandaiAktivitas}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-black text-white select-none"
    >
      {/* Elemen video utama */}
      <video
        ref={video}
        playsInline
        aria-label={judulAktif}
        onClick={() => {
          setPanelSumber(false);
          if (fase === "siap") putar();
        }}
        onCanPlay={() => {
          setProgres(100);
          setFase((f) => (f === "galat" ? f : "siap"));
        }}
        onPlay={() => {
          setMain(true);
          setProgres(100);
          setFase((f) => (f === "galat" ? f : "siap"));
          tandaiAktivitas();
        }}
        onPause={() => {
          setMain(false);
          setKontrolTampak(true);
        }}
        onTimeUpdate={(e) => setWaktu(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDurasi(e.currentTarget.duration)}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setBisu(e.currentTarget.muted);
        }}
        className="h-full w-full object-contain"
      >
        {subtitle.map((s) => (
          <track key={s.bahasa} kind="subtitles" srcLang={s.bahasa} label={s.label} src={s.src} />
        ))}
      </video>

      {/* Layar pemuatan sinematik (selaras referensi) */}
      <div
        role={sedangMemuat ? "status" : undefined}
        aria-live={sedangMemuat ? "polite" : undefined}
        aria-hidden={!sedangMemuat}
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center transition-opacity duration-500 ${
          sedangMemuat ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Cahaya latar buram dari backdrop */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {backdrop ? (
            <Image
              src={backdrop}
              alt=""
              fill
              sizes="100vw"
              priority
              className="scale-110 object-cover opacity-40 blur-3xl saturate-125"
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(129,22,224,0.22),rgba(0,0,0,0)_65%)]" />
          )}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.25)_0%,rgba(0,0,0,0.78)_58%,#000000_92%)]" />
        </div>

        {/* Konten tengah: logo, genre, status menghubungkan, bilah progres, info sumber */}
        <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
          {logo ? (
            <div className="relative mb-5 h-24 w-full max-w-[min(78vw,460px)] sm:h-32 md:h-36">
              <Image
                src={logo}
                alt={judulAktif}
                fill
                sizes="(min-width: 768px) 460px, 78vw"
                priority
                className="object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]"
              />
            </div>
          ) : (
            <h1 className="mb-4 text-3xl font-extrabold tracking-[0.18em] text-white uppercase drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)] sm:text-5xl md:text-6xl">
              {judulAktif}
            </h1>
          )}

          {(genre.length > 0 || subjudul) && (
            <p className="mb-6 text-[11px] font-medium tracking-[0.22em] text-white/55 uppercase sm:text-xs">
              {genre.length > 0 ? genre.slice(0, 3).join(" / ") : subjudul}
            </p>
          )}

          <p className="mb-4 text-xs font-bold tracking-[0.14em] text-white uppercase sm:text-sm">
            {teksStatus}
            <span aria-hidden className="animate-kursor ml-0.5 inline-block">
              _
            </span>
          </p>

          <div
            aria-label="Progres pemuatan"
            aria-valuenow={Math.round(progres)}
            aria-valuemin={0}
            aria-valuemax={100}
            role="progressbar"
            className="mb-4 h-[3px] w-64 overflow-hidden rounded-full bg-white/20 sm:w-80"
          >
            <div
              className="h-full rounded-full bg-white transition-[width] duration-300 ease-out"
              style={{ width: `${Math.min(100, Math.max(8, progres))}%` }}
            />
          </div>

          <p className="flex items-center gap-2 text-xs font-medium text-white/90 sm:text-sm">
            <span>Temuton | {labelKualitas}</span>
            <span aria-hidden className="text-white/35">
              /
            </span>
            <span>Source 01</span>
          </p>
          {subjudul && genre.length > 0 && <p className="mt-2 text-xs text-white/45">{subjudul}</p>}
        </div>

        {/* Catatan bawah */}
        <p className="absolute inset-x-6 bottom-6 z-10 text-center text-xs text-white/75 sm:bottom-8 sm:text-sm">
          Periksa koneksi internet Anda jika terjadi buffering.
        </p>
      </div>

      {/* Layar galat dengan gaya sinematik yang sama */}
      {fase === "galat" && galat && (
        <div role="alert" className="absolute inset-0 z-25 flex flex-col items-center justify-center bg-black px-6 text-center">
          {backdrop && (
            <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
              <Image src={backdrop} alt="" fill sizes="100vw" className="scale-110 object-cover opacity-25 blur-3xl" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.45)_0%,#000000_85%)]" />
            </div>
          )}
          <div className="relative z-10 flex max-w-md flex-col items-center gap-4">
            <h2 className="text-lg font-bold tracking-wider uppercase">{judulAktif}</h2>
            <p className="text-sm text-white/75">{galat}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={ulangi}
                className="flex cursor-pointer items-center gap-2 rounded-kartu bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/85"
              >
                <RotateCw aria-hidden size={16} />
                Coba lagi
              </button>
              <Link
                href={tautanBalik}
                className="rounded-kartu bg-white/15 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/25"
              >
                Kembali ke detail
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Bilah atas melayang: tombol kembali (<) kiri dan ikon awan (sumber) kanan */}
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-4 transition-opacity duration-300 sm:px-6 sm:py-5 ${
          tampilkanBar ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-3">
          <Link
            href={tautanBalik}
            aria-label="Kembali ke detail"
            className="grid size-10 place-content-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white"
          >
            <ChevronLeft aria-hidden size={28} strokeWidth={2.2} />
          </Link>
          {fase === "siap" && (
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-semibold text-white drop-shadow">{judulAktif}</p>
              {subjudul && <p className="truncate text-xs text-white/65">{subjudul}</p>}
            </div>
          )}
        </div>

        <div className="pointer-events-auto relative">
          <button
            type="button"
            aria-label="Info sumber dan server"
            aria-expanded={panelSumber}
            onClick={() => setPanelSumber((v) => !v)}
            className="grid size-10 cursor-pointer place-content-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white"
          >
            <Cloud aria-hidden size={24} className="fill-current" />
          </button>

          {panelSumber && (
            <div className="absolute top-12 right-0 w-72 space-y-3 rounded-xl border border-white/15 bg-black/90 p-4 text-left shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold tracking-wider text-white/60 uppercase">Sumber Stream</p>
                <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white">{labelKualitas}</span>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 text-xs">
                <p className="font-semibold text-white">Temuton | {labelKualitas} / Source 01</p>
                {infoStream && <p className="mt-1 truncate text-white/60">{infoStream}</p>}
              </div>

              {navigasiEpisode && (navigasiEpisode.sebelumnya || navigasiEpisode.berikutnya || (navigasiEpisode.daftar?.length ?? 0) > 1) && (
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <p className="text-xs font-semibold tracking-wider text-white/60 uppercase">Episode</p>
                  {(navigasiEpisode.sebelumnya || navigasiEpisode.berikutnya) && (
                    <div className="flex gap-2">
                      {navigasiEpisode.sebelumnya && (
                        <Link
                          href={navigasiEpisode.sebelumnya}
                          className="flex-1 rounded-lg bg-white/10 px-3 py-1.5 text-center text-xs hover:bg-white/20"
                        >
                          ← Sebelumnya
                        </Link>
                      )}
                      {navigasiEpisode.berikutnya && (
                        <Link
                          href={navigasiEpisode.berikutnya}
                          className="flex-1 rounded-lg bg-white/10 px-3 py-1.5 text-center text-xs hover:bg-white/20"
                        >
                          Berikutnya →
                        </Link>
                      )}
                    </div>
                  )}
                  {navigasiEpisode.daftar && navigasiEpisode.daftar.length > 1 && (
                    <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                      {navigasiEpisode.daftar.map((ep) => (
                        <Link
                          key={ep.id}
                          href={`/tonton/${ep.id}`}
                          aria-current={ep.aktif ? "page" : undefined}
                          className="rounded-md bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20 aria-[current=page]:bg-aktif"
                        >
                          {ep.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={ulangi}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
              >
                <RotateCw aria-hidden size={14} />
                Muat ulang sumber
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Kontrol pemutaran bawah (muncul saat video siap) */}
      {fase === "siap" && (
        <div
          className={`absolute inset-x-0 bottom-0 z-30 space-y-2 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pt-10 pb-4 transition-opacity duration-300 sm:px-6 ${
            tampilkanBar ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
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
              tandaiAktivitas();
            }}
            className="w-full cursor-pointer accent-white"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={putar} aria-label={main ? "Jeda" : "Putar"} className={ikon}>
              {main ? <Pause aria-hidden size={22} /> : <Play aria-hidden size={22} />}
            </button>
            <button type="button" onClick={() => (video.current!.muted = !bisu)} aria-label={bisu ? "Nyalakan suara" : "Bisukan"} className={ikon}>
              {bisu ? <VolumeX aria-hidden size={22} /> : <Volume2 aria-hidden size={22} />}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.05}
              value={bisu ? 0 : volume}
              onChange={(e) => aturVolume(Number(e.target.value))}
              className="w-20 cursor-pointer accent-white"
            />
            <span className="text-xs text-white/75 tabular-nums sm:text-sm">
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
                    const idx = Number(v);
                    setPilihan(idx);
                    if (hls.current) hls.current.currentLevel = idx;
                    if (idx >= 0 && kualitas[idx]) setLabelKualitas(labelResolusi(kualitas[idx]));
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
      )}
    </div>
  );
}
