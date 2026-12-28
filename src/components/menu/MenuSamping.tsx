"use client";

import { Bookmark, Clapperboard, House, LayoutGrid, Search, Tv } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA } from "@/lib/gsap/motion";

const MENU = [
  { href: "/cari", label: "Cari", Ikon: Search },
  { href: "/", label: "Beranda", Ikon: House },
  { href: "/film", label: "Film", Ikon: Clapperboard },
  { href: "/serial", label: "Serial", Ikon: Tv },
  { href: "/kategori", label: "Kategori", Ikon: LayoutGrid },
  { href: "/daftar-saya", label: "My List", Ikon: Bookmark },
];

const LEBAR_LEBAR = 220;

/** Tiap ikon punya gerakan sendiri yang sesuai bendanya. Hanya isi SVG yang digerakkan. */
const GERAK_IKON: Record<string, (svg: SVGSVGElement) => void> = {
  // Kaca pembesar berkeliling seperti sedang mencari.
  "/cari": (svg) =>
    void gsap
      .timeline()
      .to(svg, { keyframes: { x: [0, 4, 0, -4, 0], y: [0, -3, -5, -3, 0] }, duration: 0.7, ease: "sine.inOut" })
      .fromTo(svg, { rotation: -20 }, { rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }),
  // Rumah melompat, mendarat, lalu pintunya terbuka.
  "/": (svg) =>
    void gsap
      .timeline()
      .to(svg, { scaleX: 1.2, scaleY: 0.75, duration: 0.12, transformOrigin: "50% 100%" })
      .to(svg, { y: -10, scaleX: 0.9, scaleY: 1.15, duration: 0.22, ease: "power2.out" })
      .to(svg, { y: 0, scaleX: 1, scaleY: 1, duration: 0.5, ease: "bounce.out" })
      .fromTo(svg.children[0], { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.45, ease: "back.out(3)" }, 0.45),
  // Tutup papan adegan terbuka lalu "cekrek". Bentuk ke-3 adalah badannya.
  "/film": (svg) => {
    const tutup = [0, 1, 3].map((i) => svg.children[i]);
    gsap
      .timeline()
      .to(tutup, { rotation: -28, svgOrigin: "3 11", duration: 0.28, ease: "power2.out" })
      .to(tutup, { rotation: 0, svgOrigin: "3 11", duration: 0.14, ease: "power4.in" })
      .to(svg, { y: 3, duration: 0.07, yoyo: true, repeat: 1 });
  },
  // TV menyala: antena bergoyang, layar membuka dari garis tipis.
  "/serial": (svg) =>
    void gsap
      .timeline()
      .fromTo(svg.children[1], { scaleY: 0.08, transformOrigin: "50% 50%" }, { scaleY: 1, duration: 0.5, ease: "back.out(2.5)" })
      .fromTo(svg.children[0], { rotation: -30, transformOrigin: "50% 100%" }, { rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.3)" }, 0.1),
  // Empat kotak muncul bergiliran sambil berputar.
  "/kategori": (svg) =>
    void gsap.fromTo(
      svg.children,
      { scale: 0, rotation: -90, transformOrigin: "50% 50%" },
      { scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.5)", stagger: 0.09 },
    ),
  // Penanda buku jatuh ke tempatnya dan terisi sebentar.
  "/daftar-saya": (svg) =>
    void gsap
      .timeline()
      .fromTo(svg, { y: -14, scaleY: 1.25 }, { y: 0, scaleY: 1, duration: 0.6, ease: "bounce.out" })
      .fromTo(svg, { fill: "currentColor", fillOpacity: 1 }, { fillOpacity: 0, duration: 0.6, ease: "power1.in" }, 0.45)
      .set(svg, { clearProps: "fill,fillOpacity" }),
};

/** Menu samping melayang (≥768px) yang menjadi bilah bawah di ponsel. */
export function MenuSamping() {
  const path = usePathname();
  if (path.startsWith("/tonton")) return null;
  return <IsiMenuSamping path={path} />;
}

function IsiMenuSamping({ path }: { path: string }) {
  const scope = useRef<HTMLElement>(null);

  const { contextSafe } = useGSAP({ scope });

  // Kotak ungu meluncur dari menu lama ke menu yang dipilih.
  const letakkan = contextSafe((gerak: boolean) => {
    const nav = scope.current!;
    const penanda = nav.querySelector<HTMLElement>("[data-penanda]")!;
    const ikon = nav.querySelector('[aria-current="page"] [data-ikon]');
    gsap.killTweensOf(penanda);
    if (!ikon) {
      gsap.set(penanda, { opacity: 0 });
      return;
    }
    const n = nav.getBoundingClientRect();
    const r = ikon.getBoundingClientRect();
    const tujuan = { x: r.left - n.left - nav.clientLeft, y: r.top - n.top - nav.clientTop };
    const tampak = Number(gsap.getProperty(penanda, "opacity")) > 0;
    gsap.set(penanda, { width: r.width, height: r.height, opacity: 1, scaleX: 1, scaleY: 1 });
    if (!gerak || !tampak || window.matchMedia(MEDIA.reduksi).matches) {
      gsap.set(penanda, tujuan);
      return;
    }
    // Sedikit memanjang searah geraknya, seperti cairan.
    const tegak = !window.matchMedia(MEDIA.ponsel).matches;
    gsap
      .timeline()
      .to(penanda, { ...tujuan, duration: 0.55, ease: "power3.inOut" }, 0)
      .to(penanda, { [tegak ? "scaleY" : "scaleX"]: 1.5, duration: 0.27, ease: "power2.in" }, 0)
      .to(penanda, { scaleX: 1, scaleY: 1, duration: 0.45, ease: "back.out(2)" }, 0.27);
  });

  useGSAP(() => letakkan(true), { scope, dependencies: [path] });

  // Saat menu dipencet: ikonnya beraksi dan cincin memancar dari kotaknya.
  const pencet = contextSafe((href: string, tautan: HTMLElement) => {
    if (window.matchMedia(MEDIA.reduksi).matches) return;
    const svg = tautan.querySelector("svg");
    if (!svg || gsap.isTweening([svg, ...svg.children])) return;
    GERAK_IKON[href]?.(svg);
    gsap.fromTo(
      tautan.querySelector("[data-riak]"),
      { scale: 0.7, opacity: 0.9 },
      { scale: 1.7, opacity: 0, duration: 0.6, ease: "power2.out", overwrite: true },
    );
  });

  useEffect(() => {
    const ulang = () => letakkan(false);
    window.addEventListener("resize", ulang);
    return () => window.removeEventListener("resize", ulang);
  }, [letakkan]);

  const atur = contextSafe((buka: boolean) => {
    const nav = scope.current!;
    if (window.matchMedia(MEDIA.ponsel).matches) return;
    const reduksi = window.matchMedia(MEDIA.reduksi).matches;
    const label = gsap.utils.toArray<HTMLElement>("[data-label]", nav);
    const latar = nav.querySelector("[data-latar-menu]");
    const sempit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--lebar-menu"));

    gsap.to(nav, {
      width: buka ? LEBAR_LEBAR : sempit,
      duration: reduksi ? 0 : DURASI.menu,
      overwrite: "auto",
      // Kembalikan ke nilai CSS agar ikut berubah saat ukuran layar berganti.
      onComplete: () => void (!buka && gsap.set(nav, { clearProps: "width" })),
    });
    gsap.to(latar, { opacity: buka ? 1 : 0, duration: reduksi ? DURASI.cepat : DURASI.menu, overwrite: "auto" });
    gsap.to(label, {
      opacity: buka ? 1 : 0,
      x: buka || reduksi ? 0 : -8,
      duration: DURASI.cepat,
      stagger: buka && !reduksi ? 0.03 : 0,
      // true, bukan "auto": label yang masih antre di stagger harus ikut dibatalkan.
      overwrite: true,
    });
  });

  return (
    <nav
      ref={scope}
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-tombol bg-latar pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-(--lebar-menu) md:overflow-hidden md:border-0 md:bg-transparent md:pb-0"
      onPointerEnter={(e) => e.pointerType === "mouse" && atur(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && !scope.current!.querySelector(":focus-visible") && atur(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && atur(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && atur(false)}
    >
      <div aria-hidden className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-latar to-transparent md:block" />
      <div data-latar-menu aria-hidden className="absolute inset-0 -z-10 hidden bg-latar/95 opacity-0 md:block" />
      <span data-penanda aria-hidden className="pointer-events-none absolute top-0 left-0 -z-10 rounded-kartu bg-aktif opacity-0" />
      <ul className="flex md:h-full md:w-55 md:flex-col md:justify-center md:gap-2">
        {MENU.map(({ href, label, Ikon }) => {
          const aktif = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href} className="flex-1 md:flex-none md:px-3 lg:px-5">
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                onClick={(e) => pencet(href, e.currentTarget)}
                className="group flex flex-col items-center gap-1 py-2 -outline-offset-2 md:flex-row md:gap-4 md:py-0"
              >
                <span
                  data-ikon
                  className={`relative grid size-9 shrink-0 place-content-center rounded-kartu md:size-12 ${aktif ? "" : "text-teks-2 group-hover:bg-tombol group-hover:text-teks"}`}
                >
                  <span data-riak aria-hidden className="pointer-events-none absolute inset-0 rounded-kartu border-2 border-aksen opacity-0" />
                  <Ikon aria-hidden size={22} strokeWidth={1.75} className="overflow-visible" />
                </span>
                <span data-label className="text-[11px] whitespace-nowrap md:text-aksi md:opacity-0">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
