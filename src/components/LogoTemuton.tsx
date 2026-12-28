"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";

// Logo dipecah per bentuk supaya tiap huruf bisa bergerak sendiri.
// [berkas, kiri %, atas %, lebar %, lebar px, tinggi px] terhadap kotak 1323×331.
const BAGIAN: [string, number, number, number, number, number][] = [
  ["t", 0.0, 14.199, 29.932, 396, 234],
  ["e", 16.931, 44.411, 10.28, 136, 100],
  ["m", 26.304, 31.118, 20.937, 277, 144],
  ["u", 46.788, 31.118, 14.21, 188, 144],
  ["t2", 59.637, 21.45, 10.204, 135, 176],
  ["o", 68.103, 30.211, 12.32, 163, 153],
  ["n", 79.365, 31.118, 13.379, 177, 145],
  ["play", 71.051, 39.577, 7.029, 93, 93],
  ["garis1", 18.141, 12.387, 5.669, 75, 46],
  ["garis2", 22.222, 10.876, 5.971, 79, 47],
  ["garis3", 26.531, 9.366, 6.349, 84, 47],
  ["lengkung-atas", 71.051, 0.0, 28.949, 383, 231],
  ["lengkung-bawah", 74.301, 78.852, 14.89, 197, 70],
];

// Lengkung digambar menyusuri busurnya: pusat busur dan rentang sudut tiap lengkung.
const BUSUR: Record<string, { dari: number; rentang: number; pusat: string; cahaya: string }> = {
  "lengkung-atas": { dari: -65, rentang: 175, pusat: "31% 92%", cahaya: "#d0ff00" },
  "lengkung-bawah": { dari: 115, rentang: 70, pusat: "-12% -270%", cahaya: "#8116e0" },
};

const gambarBusur = (b: (typeof BUSUR)[string]) =>
  `conic-gradient(from ${b.dari}deg at ${b.pusat}, #000 calc(var(--sapu, 1) * ${b.rentang}deg), transparent 0)`;

// Irisan cahaya sempit yang berjalan di sepanjang busur (tersembunyi bila --kilau tidak diisi).
const kilauBusur = (b: (typeof BUSUR)[string]) => {
  const posisi = `var(--kilau, -0.5) * ${b.rentang}deg`;
  return `conic-gradient(from ${b.dari}deg at ${b.pusat}, transparent calc(${posisi} - 22deg), #000 calc(${posisi}), transparent calc(${posisi} + 3deg))`;
};

const HURUF = new Set(["t", "e", "m", "u", "t2", "o", "n"]);
const jenis = (nama: string) => (HURUF.has(nama) ? "huruf" : nama.startsWith("garis") ? "garis" : nama);

type Props = {
  /** "langsung": langsung dimainkan saat tampil (logo atas). "gulir": dimainkan saat masuk layar (footer). */
  pemicu?: "langsung" | "gulir";
  /** Ukuran kecil (header atas): pendar sedikit lebih rapat agar tetap tajam. */
  kecil?: boolean;
  className?: string;
};

export function LogoTemuton({ pemicu = "langsung", kecil = false, className = "" }: Props) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.gerak, () => {
        const q = gsap.utils.selector(scope);

        const masuk = gsap
          .timeline({ paused: pemicu === "gulir", defaults: { duration: 1.5, ease: "power2.inOut" } })
          .fromTo(q('[data-bagian="huruf"]'), { yPercent: 28, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.07 }, 0)
          // Garis ungu mengatup seperti papan adegan, satu per satu.
          .fromTo(
            q('[data-bagian="garis"]'),
            { rotation: -55, xPercent: -60, yPercent: -90, opacity: 0, transformOrigin: "0% 100%" },
            { rotation: 0, xPercent: 0, yPercent: 0, opacity: 1, duration: 0.75, ease: "back.out(2.2)", stagger: 0.14 },
            0.45,
          )
          .fromTo(q("[data-putih]"), { opacity: 1 }, { opacity: 0, duration: 0.5, stagger: 0.14 }, 0.95)
          // Lengkung tergores menyusuri busurnya, dengan cahaya di ujung goresan.
          .fromTo(q("[data-sapu]"), { "--sapu": 0 }, { "--sapu": 1, duration: 1.5, stagger: 0.3 }, 0.5)
          .fromTo(q("[data-kilau]"), { "--kilau": 0 }, { "--kilau": 1.15, duration: 1.6, stagger: 0.3 }, 0.5)
          // Setelah tergores, bayangannya memancar keluar lalu lenyap.
          .fromTo(
            q("[data-gema]"),
            { scale: 1, opacity: 0.8, immediateRender: false },
            { scale: 1.22, opacity: 0, duration: 1.1, ease: "power2.out", stagger: 0.3, immediateRender: false },
            1.9,
          )
          .fromTo(q('[data-bagian="play"]'), { scale: 0.4, rotation: -90, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1 }, 0.65);

        // Sesudahnya, cahaya terus berlari di lengkung dan berkedip bergantian di garis ungu.
        const kilau = gsap
          .timeline({ paused: pemicu === "gulir", repeat: -1, repeatDelay: 1.6, delay: 3 })
          .fromTo(
            q("[data-kilau]"),
            { "--kilau": 0 },
            { "--kilau": 1.15, duration: 1.3, ease: "power1.inOut", stagger: 0.35, immediateRender: false },
            0,
          )
          .fromTo(
            q("[data-putih]"),
            { opacity: 0 },
            { opacity: 0.75, duration: 0.18, yoyo: true, repeat: 1, stagger: 0.12, immediateRender: false },
            0.2,
          );

        let amati: ResizeObserver | undefined;
        if (pemicu === "gulir") {
          ScrollTrigger.create({
            trigger: scope.current,
            start: "top 92%",
            onEnter: () => {
              masuk.restart();
              kilau.restart(true);
            },
            onLeaveBack: () => {
              masuk.pause(0);
              kilau.pause(0);
            },
          });
          amati = new ResizeObserver(segarkanScrollTrigger);
          amati.observe(document.body);
        }

        // Huruf yang disentuh kursor (atau diketuk) melompat lalu memantul.
        const lompat = ({ currentTarget }: Event) => {
          if (gsap.isTweening(currentTarget)) return;
          gsap
            .timeline()
            .to(currentTarget, { yPercent: -22, duration: 0.25, ease: "power2.out" })
            .to(currentTarget, { yPercent: 0, duration: 0.8, ease: "bounce.out" });
        };
        const semua = q('[data-bagian="huruf"]');
        semua.forEach((h) => h.addEventListener("pointerenter", lompat));

        // Tombol putar berdenyut pelan; disentuh, ia berputar.
        gsap.to(q("[data-play-gambar]"), { scale: 1.14, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true });
        const [play] = q('[data-bagian="play"]');
        const putar = () => {
          if (!gsap.isTweening(play)) gsap.fromTo(play, { rotation: 0 }, { rotation: 360, duration: 0.7, ease: "power3.inOut" });
        };
        play?.addEventListener("pointerenter", putar);

        return () => {
          play?.removeEventListener("pointerenter", putar);
          amati?.disconnect();
          semua.forEach((h) => h.removeEventListener("pointerenter", lompat));
        };
      });
    },
    { scope, dependencies: [pemicu] },
  );

  const radiusPendar = kecil ? 6 : 14;

  return (
    <div ref={scope} aria-hidden className={`relative aspect-[1323/331] select-none ${className}`}>
      {BAGIAN.map(([nama, kiri, atas, lebar, pw, ph]) => {
        const busur = BUSUR[nama];
        const gambar = (
          <Image src={`/logo/${nama}.png`} alt="" width={pw} height={ph} unoptimized className="block h-auto w-full" />
        );
        const putih = { filter: "brightness(0) invert(1)" };
        return (
          <span
            key={nama}
            data-bagian={jenis(nama)}
            className="absolute block"
            style={{
              left: `${kiri}%`,
              top: `${atas}%`,
              width: `${lebar}%`,
              // Pendar di pembungkus, supaya tidak terpotong mask di dalamnya.
              filter: busur ? `drop-shadow(0 0 ${radiusPendar}px ${busur.cahaya}80)` : undefined,
            }}
          >
            {busur ? (
              <>
                <span data-sapu className="block" style={{ maskImage: gambarBusur(busur) }}>
                  {gambar}
                </span>
                <span data-kilau className="absolute inset-0" style={{ maskImage: kilauBusur(busur), ...putih }}>
                  {gambar}
                </span>
                <span data-gema className="absolute inset-0 opacity-0">
                  {gambar}
                </span>
              </>
            ) : (
              <span data-play-gambar={nama === "play" ? "" : undefined} className="block">
                {gambar}
              </span>
            )}
            {nama.startsWith("garis") && (
              <span data-putih className="absolute inset-0 opacity-0" style={putih}>
                {gambar}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** Logo Temuton beranimasi di pojok kanan atas (tersembunyi di halaman pemutar). */
export function LogoAtas() {
  const path = usePathname();
  if (path.startsWith("/tonton")) return null;
  return (
    <Link href="/" aria-label="Temuton, ke Beranda" className="absolute top-3 right-(--tepi) z-20 block w-28 rounded-kartu md:top-5 md:w-44">
      <LogoTemuton pemicu="langsung" kecil className="w-full" />
    </Link>
  );
}
