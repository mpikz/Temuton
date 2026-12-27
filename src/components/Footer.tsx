"use client";

import { Outfit } from "next/font/google";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";

// Huruf geometris bulat khusus untuk tulisan besar di footer.
const huruf = Outfit({ subsets: ["latin"], weight: "800", display: "swap" });

export function Footer() {
  const path = usePathname();
  // Admin dan pemutar tetap tenang: tanpa footer memantul.
  if (path.startsWith("/admin") || path.startsWith("/tonton")) return <div aria-hidden className="h-20 md:hidden" />; // ruang menu bawah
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
          gsap.fromTo(
            q("[data-huruf]"),
            { y: -90, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.1, ease: "bounce.out", stagger: 0.08, overwrite: true },
          );
        };
        ScrollTrigger.create({
          trigger: scope.current,
          start: "top 92%",
          onEnter: (t) => pantul(t.getVelocity()),
        });
        // Tinggi halaman berubah saat data dan gambar selesai dimuat.
        const amati = new ResizeObserver(segarkanScrollTrigger);
        amati.observe(document.body);
        // Huruf yang disentuh kursor (atau diketuk) melompat lalu memantul.
        const lompat = ({ currentTarget }: Event) => {
          // Jangan diulang selagi melompat, walau kursor keluar-masuk hurufnya.
          if (gsap.isTweening(currentTarget)) return;
          gsap
            .timeline()
            .to(currentTarget, { yPercent: -22, duration: 0.25, ease: "power2.out" })
            .to(currentTarget, { yPercent: 0, duration: 0.8, ease: "bounce.out" });
        };
        const semua = q("[data-huruf]");
        semua.forEach((h) => h.addEventListener("pointerenter", lompat));
        return () => {
          amati.disconnect();
          semua.forEach((h) => h.removeEventListener("pointerenter", lompat));
        };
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
        <div aria-hidden className={`${huruf.className} flex justify-center text-[22vw] leading-[1.05] tracking-tight text-aksen select-none`}>
          {Array.from("Temuton", (h, i) => (
            <span key={i} data-huruf className="inline-block">
              {h}
            </span>
          ))}
        </div>
        <div className="mx-(--tepi) space-y-1 border-t border-teks/10 pt-4 text-center text-sm text-teks-2">
          <p>Data film dan serial dari TMDB. Ketersediaan layanan dari JustWatch.</p>
          <p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </div>
      </div>
    </footer>
  );
}
