"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA } from "@/lib/gsap/motion";

/** `kueri` adalah parameter URL saat ini; nomor halaman diganti di dalamnya. */
type Props = { halaman: number; total: number; kueri: string };

/** Nomor yang ditampilkan: awal, akhir, dan sekitar halaman sekarang. 0 berarti elipsis. */
function deretNomor(halaman: number, total: number): number[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const awal = Math.min(Math.max(halaman - 1, 2), total - 3);
  const tengah = [awal, awal + 1, awal + 2];
  return [1, ...(awal > 2 ? [0] : []), ...tengah, ...(awal + 2 < total - 1 ? [0] : []), total];
}

const BULAT = "grid h-11 min-w-11 place-content-center rounded-full px-2 text-sm font-semibold tabular-nums";
const PANAH = "group grid size-12 shrink-0 place-content-center rounded-full";
const TEKAN = "transition-transform duration-200 motion-safe:hover:scale-110 motion-safe:active:scale-90";

export function Halaman({ halaman, total, kueri }: Props) {
  const scope = useRef<HTMLElement>(null);
  const tautan = (tujuan: number) => {
    const q = new URLSearchParams(kueri);
    q.set("halaman", String(tujuan));
    return `?${q}`;
  };

  // Muncul saat terlihat pertama kali, dan diputar lagi setiap ganti halaman.
  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.gerak, () => {
        const q = gsap.utils.selector(scope);
        gsap
          .timeline({ scrollTrigger: { trigger: scope.current, start: "top 95%", once: true } })
          .from(q("[data-butir]"), { y: 18, opacity: 0, duration: 0.45, ease: "back.out(2)", stagger: 0.05 })
          .from(q("[data-bulatan]"), { scale: 0, duration: 0.55, ease: "back.out(2.5)" }, 0.15)
          .fromTo(q("[data-riak]"), { scale: 1, opacity: 0.9 }, { scale: 1.9, opacity: 0, duration: 0.8, ease: "power2.out" }, 0.45);
      });
    },
    { scope, dependencies: [halaman], revertOnUpdate: true },
  );

  const panah = (maju: boolean) => {
    const tujuan = halaman + (maju ? 1 : -1);
    const label = maju ? "Berikutnya" : "Sebelumnya";
    const Ikon = maju ? ChevronRight : ChevronLeft;
    const ikon = (
      <Ikon
        aria-hidden
        size={20}
        className={`transition-transform duration-200 ${maju ? "motion-safe:group-hover:translate-x-1" : "motion-safe:group-hover:-translate-x-1"}`}
      />
    );
    if (tujuan < 1 || tujuan > total) {
      return (
        <span aria-hidden data-butir className={`${PANAH} text-teks-2/30`}>
          {ikon}
        </span>
      );
    }
    return (
      <span data-butir>
        <Link
          href={tautan(tujuan)}
          scroll={false}
          aria-label={label}
          className={`${PANAH} ${TEKAN} ${maju ? "bg-aksen text-latar" : "bg-tombol hover:bg-aktif"}`}
        >
          {ikon}
        </Link>
      </span>
    );
  };

  return (
    <nav ref={scope} aria-label="Halaman hasil" className="flex items-center justify-center gap-2 py-2">
      {panah(false)}
      <ul className="flex items-center gap-1">
        {deretNomor(halaman, total).map((n, i) => (
          // Di ponsel sempit nomor awal dan akhir disembunyikan supaya muat.
          <li key={n || `jeda-${i}`} data-butir className={n === 0 || Math.abs(n - halaman) > 1 ? "max-sm:hidden" : ""}>
            {n === 0 ? (
              <span aria-hidden className="px-1 text-teks-2">
                …
              </span>
            ) : n === halaman ? (
              <span aria-current="page" className={`${BULAT} relative isolate`}>
                <span aria-hidden data-bulatan className="absolute inset-0 -z-10 rounded-full bg-aktif" />
                <span aria-hidden data-riak className="pointer-events-none absolute inset-0 rounded-full border-2 border-aktif opacity-0" />
                {n}
              </span>
            ) : (
              <Link href={tautan(n)} scroll={false} aria-label={`Halaman ${n}`} className={`${BULAT} ${TEKAN} text-teks-2 hover:bg-tombol hover:text-teks`}>
                {n}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {panah(true)}
      <p className="sr-only">
        Halaman {halaman} dari {total}
      </p>
    </nav>
  );
}
