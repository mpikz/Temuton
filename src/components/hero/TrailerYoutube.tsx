"use client";

// Pemutar YouTube untuk trailer latar. Tidak boleh dianimasikan atau ditutupi elemen lain.
import { useEffect, useRef, useState } from "react";

type Pemutar = {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
};

type ApiYoutube = {
  Player: new (el: HTMLElement, opsi: object) => Pemutar;
};

declare global {
  interface Window {
    YT?: ApiYoutube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<ApiYoutube> | undefined;

function muatApi() {
  api ??= new Promise<ApiYoutube>((selesai, gagal) => {
    if (window.YT?.Player) return selesai(window.YT);
    window.onYouTubeIframeAPIReady = () => selesai(window.YT!);
    const skrip = document.createElement("script");
    skrip.src = "https://www.youtube.com/iframe_api";
    skrip.onerror = () => {
      api = undefined;
      skrip.remove();
      gagal(new Error("API YouTube gagal dimuat"));
    };
    document.head.append(skrip);
  });
  return api;
}

type Props = {
  videoId: string;
  judul: string;
  jalan: boolean;
  suara: boolean;
  /** true saat video benar-benar diputar; false bila selesai, gagal, atau autoplay diblokir. */
  onTampil: (tampil: boolean) => void;
};

export function TrailerYoutube({ videoId, judul, jalan, suara, onTampil }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const pemutar = useRef<Pemutar | null>(null);
  const [siap, setSiap] = useState(false);
  const [tampil, setTampil] = useState(false);
  const pernahMain = useRef(false);
  const lapor = useRef(onTampil);

  useEffect(() => {
    lapor.current = onTampil;
  });

  useEffect(() => {
    let batal = false;
    const el = wadah.current!;
    const ubah = (nilai: boolean) => {
      if (batal) return;
      setTampil(nilai);
      lapor.current(nilai);
    };

    // Ditunda agar tidak bersaing dengan gambar hero (LCP) dan crossfade.
    const tunda = setTimeout(async () => {
      try {
        const yt = await muatApi();
        if (batal) return;
        const target = document.createElement("div");
        el.append(target);
        const baru = new yt.Player(target, {
          videoId,
          width: "100%",
          height: "100%",
          host: "https://www.youtube-nocookie.com",
          playerVars: { controls: 0, mute: 1, playsinline: 1, rel: 0, hl: "id", origin: location.origin },
          events: {
            onReady: () => {
              if (batal) return;
              pemutar.current = baru;
              setSiap(true);
            },
            onStateChange: ({ data }: { data: number }) => {
              if (data === 1) {
                pernahMain.current = true;
                ubah(true);
              }
              if (data === 0) ubah(false);
            },
            onError: () => ubah(false),
            onAutoplayBlocked: () => ubah(false),
          },
        });
        // Simpan juga sebelum siap agar bisa dihancurkan saat berpindah film.
        pemutar.current = baru;
      } catch {
        ubah(false);
      }
    }, 1500);

    return () => {
      batal = true;
      clearTimeout(tunda);
      pemutar.current?.destroy();
      pemutar.current = null;
      el.replaceChildren();
    };
  }, [videoId]);

  useEffect(() => {
    const p = pemutar.current;
    if (!siap || !p) return;
    if (suara) p.unMute();
    else p.mute();
    // Jangan kembalikan hasil pauseVideo(): React akan menganggapnya fungsi pembersih.
    if (!jalan) {
      p.pauseVideo();
      return;
    }
    p.playVideo();
    if (pernahMain.current) return;
    const batas = setTimeout(() => !pernahMain.current && lapor.current(false), 6000);
    return () => clearTimeout(batas);
  }, [siap, jalan, suara]);

  // Sebelum diputar, pemutar tidak terlihat sehingga backdrop yang tampil (tanpa transisi).
  return (
    <div
      ref={wadah}
      title={`Trailer ${judul}`}
      className={`size-full [&>iframe]:size-full ${tampil ? "" : "pointer-events-none opacity-0"}`}
    />
  );
}
