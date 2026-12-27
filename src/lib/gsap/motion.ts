"use client";

import { ScrollTrigger } from "./gsap";

/** Kondisi untuk gsap.matchMedia(). `gerak` dan `reduksi` saling meniadakan. */
export const MEDIA = {
  ponsel: "(max-width: 767px)",
  tablet: "(min-width: 768px) and (max-width: 1023px)",
  desktop: "(min-width: 1024px)",
  gerak: "(prefers-reduced-motion: no-preference)",
  reduksi: "(prefers-reduced-motion: reduce)",
} as const;

export const DURASI = {
  cepat: 0.2, // hover, fokus, fade reduced-motion
  sedang: 0.35, // tab, keluar teks
  menu: 0.3,
  hero: 0.9,
} as const;

let tunda: ReturnType<typeof setTimeout> | undefined;

/** Panggil setelah data atau gambar mengubah tinggi halaman; panggilan beruntun digabung. */
export function segarkanScrollTrigger() {
  clearTimeout(tunda);
  tunda = setTimeout(() => ScrollTrigger.refresh(), 100);
}
