"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

type Props = {
  jenis: "film" | "serial";
  id: number;
  musim?: number;
  episode?: number;
  judul: string;
  tautanBalik: string;
  branding?: string;
  loading?: 1 | 2 | 3;
};

/** Pemutar layar penuh memakai embed resmi vidstuck.cc (sesuai konfigurasi vidstuck.cc/demo). */
export function PemutarVidstuck({
  jenis,
  id,
  musim = 1,
  episode = 1,
  judul,
  tautanBalik,
  branding = "Temuton",
  loading = 2,
}: Props) {
  const router = useRouter();

  const embedUrl = useMemo(() => {
    const jalur = jenis === "serial" ? `tv/${id}/${musim}/${episode}` : `movie/${id}`;
    const q = new URLSearchParams({
      branding,
      loading: String(loading),
      back: "true",
    });
    return `https://vidstuck.cc/embed/${jalur}?${q.toString()}`;
  }, [jenis, id, musim, episode, branding, loading]);

  // Tangkap pesan tombol kembali (<) dari dalam iframe vidstuck.cc bila dikirim lewat postMessage.
  useEffect(() => {
    const terima = (event: MessageEvent) => {
      if (!event.origin.includes("vidstuck.cc")) return;
      const d = event.data;
      const kembali =
        d === "back" ||
        d === "close" ||
        (typeof d === "object" &&
          d !== null &&
          (d.type === "back" || d.event === "back" || d.action === "back" || d.type === "PLAYER_BACK"));
      if (kembali) router.push(tautanBalik);
    };
    window.addEventListener("message", terima);
    return () => window.removeEventListener("message", terima);
  }, [router, tautanBalik]);

  return (
    <div data-polos className="flex h-dvh w-full flex-col bg-black md:-ml-(--lebar-menu) md:w-[calc(100%+var(--lebar-menu))]">
      {/* Di HP potret, beri bilah kembali tipis di atas agar tidak menumpuk pemutar */}
      <div className="flex shrink-0 items-center px-3 py-2 md:hidden landscape:hidden">
        <Link
          href={tautanBalik}
          aria-label="Kembali ke detail"
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20"
        >
          <ChevronLeft aria-hidden size={18} />
          Kembali
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-center bg-black">
        <iframe
          key={embedUrl}
          src={embedUrl}
          title={judul}
          width="100%"
          height="100%"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin"
          style={{ width: "100%", height: "100%" }}
          className="block border-0 bg-black max-md:portrait:aspect-video max-md:portrait:h-auto!"
        />
      </div>
    </div>
  );
}
