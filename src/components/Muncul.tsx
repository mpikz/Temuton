"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";

let sudahDimuat = false;

type Props = { arah?: "bawah" | "kiri"; className?: string; children: React.ReactNode };

/**
 * Konten beranimasi: meluncur masuk saat digulir sampai terlihat, sekali saja.
 * Jangan membungkus pemutar video; pemutar tidak boleh dianimasikan.
 */
export function Muncul({ arah = "bawah", className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current!;
      // Saat dokumen pertama dibuka, yang sudah terlihat dibiarkan agar tidak berkedip (LCP tetap cepat).
      const pertama = !sudahDimuat;
      requestAnimationFrame(() => (sudahDimuat = true));
      if (pertama && el.getBoundingClientRect().top < window.innerHeight) return;
      const diam = window.matchMedia(MEDIA.reduksi).matches;
      gsap.set(el, { opacity: 0, x: !diam && arah === "kiri" ? -56 : 0, y: !diam && arah === "bawah" ? 56 : 0 });
      ScrollTrigger.create({
        trigger: el,
        start: "top 92%",
        once: true,
        onEnter: () =>
          gsap.to(el, { opacity: 1, x: 0, y: 0, duration: diam ? DURASI.cepat : 0.8, clearProps: "opacity,transform" }),
      });
      segarkanScrollTrigger();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
