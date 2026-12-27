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

/** Menu samping melayang (≥768px) yang menjadi bilah bawah di ponsel. */
export function MenuSamping() {
  const scope = useRef<HTMLElement>(null);
  const path = usePathname();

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
                className="group flex flex-col items-center gap-1 py-2 -outline-offset-2 md:flex-row md:gap-4 md:py-0"
              >
                <span
                  data-ikon
                  className={`grid size-9 shrink-0 place-content-center rounded-kartu md:size-12 ${aktif ? "" : "text-teks-2 group-hover:bg-tombol group-hover:text-teks"}`}
                >
                  <Ikon aria-hidden size={22} strokeWidth={1.75} />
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
