"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { LogoTemuton } from "@/components/LogoTemuton";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";

export function Footer() {
  const path = usePathname();
  // Admin dan pemutar tetap tenang: tanpa footer memantul.
  if (path.startsWith("/tonton")) return null;
  if (path.startsWith("/admin")) return <div aria-hidden className="h-20 md:hidden" />; // ruang menu bawah
  return <IsiFooter key={path} />;
}

function IsiFooter() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.gerak, () => {
        const q = gsap.utils.selector(scope);
        // Kubah di tepi atas memantul; makin cepat gulirannya, makin tinggi. Hanya transform.
        const pantul = (kecepatan: number) => {
          gsap.fromTo(
            q("[data-kubah]"),
            { scaleY: gsap.utils.clamp(0.6, 1.8, Math.abs(kecepatan) / 1200) },
            { scaleY: 0, duration: 1.6, ease: "elastic.out(1, 0.3)", overwrite: true },
          );
        };
        ScrollTrigger.create({
          trigger: scope.current,
          start: "top 92%",
          onEnter: (t) => pantul(t.getVelocity()),
        });
        const amati = new ResizeObserver(segarkanScrollTrigger);
        amati.observe(document.body);
        return () => amati.disconnect();
      });
    },
    { scope },
  );

  return (
    <footer ref={scope} className="relative mt-24 bg-tint pb-24 md:pb-10 md:pl-(--lebar-menu)">
      <svg
        data-kubah
        aria-hidden
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-full h-12 w-full origin-bottom scale-y-0 fill-tint"
      >
        <path d="M0 10 Q50 -10 100 10 Z" />
      </svg>

      <div className="space-y-6 pt-8">
        <p className="sr-only">Temuton</p>
        <LogoTemuton pemicu="gulir" className="mx-auto w-[88%] max-w-5xl" />
        <div className="mx-(--tepi) border-t border-teks/10 pt-4 text-center text-sm text-teks-2">
          <p>© {new Date().getFullYear()} Temuton · Semua hak cipta konten milik masing-masing pemiliknya.</p>
        </div>
      </div>
    </footer>
  );
}
