"use client";

import { Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MEDIA } from "@/lib/gsap/motion";
import { useMediaQuery } from "@/lib/useMediaQuery";

type PemutarYt = {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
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

type Props = {
  videoId: string | null;
  backdrop: string | null;
  judul: string;
};

/** Latar hero halaman detail: menampilkan backdrop lalu otomatis memutar trailer tanpa logo/kontrol YouTube. */
export function TrailerLatar({ videoId, backdrop, judul }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const tempatIframe = useRef<HTMLDivElement>(null);
  const ytRef = useRef<PemutarYt | null>(null);
  const reduksi = useMediaQuery(MEDIA.reduksi);

  const [tampil, setTampil] = useState(false);
  const [siap, setSiap] = useState(false);
  const [suara, setSuara] = useState(false);
  const [terlihat, setTerlihat] = useState(true);
  const [tabAktif, setTabAktif] = useState(true);

  const pakaiVideo = !!videoId && !reduksi;

  // Jeda otomatis saat berpindah tab atau hero digulir keluar layar.
  useEffect(() => {
    const cekTab = () => setTabAktif(!document.hidden);
    cekTab();
    document.addEventListener("visibilitychange", cekTab);

    const el = wadah.current;
    const obs =
      el && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => setTerlihat(e.isIntersecting), { threshold: 0.15 })
        : null;
    if (el && obs) obs.observe(el);

    return () => {
      document.removeEventListener("visibilitychange", cekTab);
      obs?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!pakaiVideo || !videoId) return;
    let batal = false;
    const el = tempatIframe.current!;

    const tunda = setTimeout(async () => {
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
            mute: 1,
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
              p.mute();
              p.playVideo();
            },
            onStateChange: ({ data }: { data: number }) => {
              if (batal) return;
              if (data === 1) {
                setSiap(true);
                setTampil(true);
              } else if (data === 2) {
                setTampil(false);
              } else if (data === 0) {
                p.playVideo();
              }
            },
            onError: () => {
              if (!batal) setTampil(false);
            },
          },
        });
        ytRef.current = p;
      } catch {
        if (!batal) setTampil(false);
      }
    }, 1100);

    return () => {
      batal = true;
      clearTimeout(tunda);
      ytRef.current?.destroy();
      ytRef.current = null;
      el.replaceChildren();
    };
  }, [pakaiVideo, videoId]);

  useEffect(() => {
    const p = ytRef.current;
    if (!p || !siap) return;
    if (terlihat && tabAktif) p.playVideo();
    else p.pauseVideo();
  }, [terlihat, tabAktif, siap]);

  const toggleSuara = () => {
    const p = ytRef.current;
    if (!p) return;
    if (suara) {
      p.mute();
      setSuara(false);
    } else {
      p.unMute();
      setSuara(true);
    }
  };

  return (
    <>
      <div
        ref={wadah}
        data-tujuan
        className="relative aspect-video w-full overflow-hidden bg-tint md:absolute md:inset-0 md:-z-10 md:aspect-auto"
      >
        {backdrop && (
          <Image
            src={backdrop}
            alt=""
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover object-top"
          />
        )}

        {/* Lapisan trailer otomatis: dipotong lembut agar mengisi layar penuh tanpa logo/judul YouTube */}
        {pakaiVideo && (
          <div
            aria-hidden
            title={`Trailer ${judul}`}
            className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${
              tampil ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              ref={tempatIframe}
              className="absolute top-1/2 left-1/2 aspect-video min-h-[125%] min-w-[125%] -translate-x-1/2 -translate-y-1/2 [&>iframe]:size-full"
            />
          </div>
        )}

        <div data-gradien className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-latar via-latar/75 to-transparent md:block" />
        <div data-gradien className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-latar to-transparent" />
      </div>

      {/* Tombol suara melayang di pojok kanan bawah hero saat trailer berjalan */}
      {siap && (
        <button
          type="button"
          onClick={toggleSuara}
          aria-label={suara ? "Matikan suara trailer" : "Nyalakan suara trailer"}
          title={suara ? "Matikan suara" : "Nyalakan suara"}
          className="absolute top-4 right-4 z-20 grid size-11 cursor-pointer place-content-center rounded-full bg-black/55 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-aktif md:top-auto md:right-(--tepi) md:bottom-6"
        >
          {suara ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}
        </button>
      )}
    </>
  );
}
