"use client";

import { LoaderCircle, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type PemutarYt = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(detik: number, allowSeekAhead?: boolean): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
};

type ApiYoutube = {
  Player: new (el: HTMLElement, opsi: object) => PemutarYt;
};

let janjiApi: Promise<ApiYoutube> | undefined;

function muatApiYoutube(): Promise<ApiYoutube> {
  janjiApi ??= new Promise<ApiYoutube>((selesai, gagal) => {
    const w = window as Window & { YT?: ApiYoutube; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.Player) return selesai(w.YT);
    const lama = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      lama?.();
      selesai(w.YT!);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const skrip = document.createElement("script");
      skrip.src = "https://www.youtube.com/iframe_api";
      skrip.onerror = () => {
        janjiApi = undefined;
        skrip.remove();
        gagal(new Error("API YouTube gagal dimuat"));
      };
      document.head.append(skrip);
    }
  });
  return janjiApi;
}

const formatWaktu = (detik: number) => {
  if (!Number.isFinite(detik) || detik < 0) return "0:00";
  const m = Math.floor(detik / 60);
  const d = Math.floor(detik % 60);
  return `${m}:${String(d).padStart(2, "0")}`;
};

type Props = {
  videoId: string;
  judul: string;
  backdrop?: string | null;
};

/** Pemutar trailer bergaya video native tanpa logo, judul, maupun overlay bawaan YouTube. */
export function PemutarTrailer({ videoId, judul, backdrop }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const tempatIframe = useRef<HTMLDivElement>(null);
  const ytRef = useRef<PemutarYt | null>(null);
  const timerKontrol = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [aktif, setAktif] = useState(false);
  const [siap, setSiap] = useState(false);
  const [main, setMain] = useState(false);
  const [bisu, setBisu] = useState(false);
  const [waktu, setWaktu] = useState(0);
  const [durasi, setDurasi] = useState(0);
  const [penuh, setPenuh] = useState(false);
  const [kontrolTampak, setKontrolTampak] = useState(true);

  const tandaiGerak = useCallback(() => {
    setKontrolTampak(true);
    if (timerKontrol.current) clearTimeout(timerKontrol.current);
    timerKontrol.current = setTimeout(() => {
      setKontrolTampak(false);
    }, 2500);
  }, []);

  useEffect(() => {
    if (!aktif) return;
    let batal = false;
    const el = tempatIframe.current!;

    (async () => {
      try {
        const yt = await muatApiYoutube();
        if (batal) return;
        const target = document.createElement("div");
        el.replaceChildren(target);
        const p = new yt.Player(target, {
          videoId,
          width: "100%",
          height: "100%",
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            hl: "id",
            origin: location.origin,
          },
          events: {
            onReady: () => {
              if (batal) return;
              ytRef.current = p;
              setDurasi(p.getDuration() || 0);
              p.playVideo();
            },
            onStateChange: ({ data }: { data: number }) => {
              if (batal) return;
              if (data === 1) {
                setSiap(true);
                setMain(true);
                setDurasi(p.getDuration() || 0);
                tandaiGerak();
              } else if (data === 2) {
                setMain(false);
                setKontrolTampak(true);
              } else if (data === 0) {
                setMain(false);
                setSiap(false);
                setAktif(false);
                setWaktu(0);
              }
            },
          },
        });
        ytRef.current = p;
      } catch {
        if (!batal) setAktif(false);
      }
    })();

    return () => {
      batal = true;
      ytRef.current?.destroy();
      ytRef.current = null;
      el.replaceChildren();
    };
  }, [aktif, videoId, tandaiGerak]);

  useEffect(() => {
    if (!siap || !main) return;
    const id = setInterval(() => {
      const p = ytRef.current;
      if (!p) return;
      setWaktu(p.getCurrentTime() || 0);
      const d = p.getDuration();
      if (d) setDurasi(d);
    }, 250);
    return () => clearInterval(id);
  }, [siap, main]);

  useEffect(() => {
    const ubah = () => setPenuh(document.fullscreenElement === wadah.current);
    document.addEventListener("fullscreenchange", ubah);
    return () => {
      document.removeEventListener("fullscreenchange", ubah);
      if (timerKontrol.current) clearTimeout(timerKontrol.current);
    };
  }, []);

  const toggleMain = () => {
    const p = ytRef.current;
    if (!p) return;
    if (main) p.pauseVideo();
    else p.playVideo();
    tandaiGerak();
  };

  const toggleBisu = () => {
    const p = ytRef.current;
    if (!p) return;
    if (bisu) {
      p.unMute();
      setBisu(false);
    } else {
      p.mute();
      setBisu(true);
    }
    tandaiGerak();
  };

  const geser = (detik: number) => {
    ytRef.current?.seekTo(detik, true);
    setWaktu(detik);
    tandaiGerak();
  };

  const togglePenuh = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wadah.current?.requestFullscreen?.();
  };

  return (
    <div
      ref={wadah}
      data-polos
      onPointerMove={siap ? tandaiGerak : undefined}
      className={`relative aspect-video w-full overflow-hidden bg-black select-none ${penuh ? "" : "max-w-3xl rounded-kartu"}`}
    >
      {/* Iframe YouTube dipotong atas-bawah sedikit agar judul/logo bawaan tidak pernah tampak */}
      <div
        ref={tempatIframe}
        className={`pointer-events-none absolute inset-x-0 -top-[60px] h-[calc(100%+120px)] w-full [&>iframe]:size-full ${
          siap ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Poster awal & transisi sebelum frame pertama jalan */}
      {!siap && (
        <button
          type="button"
          onClick={() => setAktif(true)}
          aria-label={`Putar trailer ${judul}`}
          className="group absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-tint"
        >
          {backdrop && (
            <Image
              src={backdrop}
              alt=""
              fill
              sizes="100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-black/35 transition-colors group-hover:bg-black/25" />
          <span className="relative z-10 grid size-16 place-content-center rounded-full bg-black/60 text-white ring-1 ring-white/30 backdrop-blur-md transition-all group-hover:scale-110 group-hover:bg-aksen group-hover:text-latar group-hover:ring-aksen">
            {aktif ? <LoaderCircle aria-hidden size={28} className="animate-spin" /> : <Play aria-hidden size={28} className="ml-0.5 fill-current" />}
          </span>
        </button>
      )}

      {/* Lapisan klik pemutar & overlay jeda bersih (menutup overlay rekomendasi YouTube) */}
      {siap && (
        <div
          onClick={toggleMain}
          className={`absolute inset-0 z-10 flex cursor-pointer items-center justify-center transition-colors duration-200 ${
            main ? "bg-transparent" : "bg-black/55 backdrop-blur-[2px]"
          }`}
        >
          {!main && (
            <span className="grid size-16 place-content-center rounded-full bg-black/65 text-white ring-1 ring-white/30 backdrop-blur-md">
              <Play aria-hidden size={28} className="ml-0.5 fill-current" />
            </span>
          )}
        </div>
      )}

      {/* Kontrol video native di bagian bawah */}
      {siap && (
        <div
          className={`absolute inset-x-0 bottom-0 z-20 space-y-1.5 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pt-8 pb-2.5 transition-opacity duration-300 ${
            kontrolTampak || !main ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <input
            type="range"
            aria-label="Geser posisi trailer"
            min={0}
            max={durasi || 0}
            step={0.5}
            value={waktu}
            onChange={(e) => geser(Number(e.target.value))}
            className="w-full cursor-pointer accent-aksen"
          />
          <div className="flex items-center gap-2 text-white">
            <button
              type="button"
              onClick={toggleMain}
              aria-label={main ? "Jeda trailer" : "Putar trailer"}
              className="grid size-9 cursor-pointer place-content-center rounded-kartu hover:bg-white/15"
            >
              {main ? <Pause aria-hidden size={18} /> : <Play aria-hidden size={18} />}
            </button>
            <button
              type="button"
              onClick={toggleBisu}
              aria-label={bisu ? "Nyalakan suara" : "Bisukan"}
              className="grid size-9 cursor-pointer place-content-center rounded-kartu hover:bg-white/15"
            >
              {bisu ? <VolumeX aria-hidden size={18} /> : <Volume2 aria-hidden size={18} />}
            </button>
            <span className="text-xs text-white/80 tabular-nums">
              {formatWaktu(waktu)} / {formatWaktu(durasi)}
            </span>
            <button
              type="button"
              onClick={togglePenuh}
              aria-label={penuh ? "Keluar layar penuh" : "Layar penuh"}
              className="ml-auto grid size-9 cursor-pointer place-content-center rounded-kartu hover:bg-white/15"
            >
              {penuh ? <Minimize aria-hidden size={18} /> : <Maximize aria-hidden size={18} />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
