"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Muncul } from "@/components/Muncul";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA } from "@/lib/gsap/motion";

/** `bebas`: tanpa scroll snap, untuk rak yang lebar kartunya berubah-ubah. */
type Props = { judul: string; kepala?: React.ReactNode; bebas?: boolean; children: React.ReactNode };

/** Deretan geser: sentuhan memakai scroll bawaan browser, tombol panah meluncur lewat GSAP. */
export function Rak({ judul, kepala, bebas, children }: Props) {
  const daftar = useRef<HTMLUListElement>(null);
  const tujuan = useRef(0);
  const { contextSafe } = useGSAP();
  const geser = contextSafe((arah: 1 | -1) => {
    const el = daftar.current!;
    // Klik beruntun dihitung dari tujuan sebelumnya, bukan dari posisi di tengah jalan.
    const dari = gsap.isTweening(el) ? tujuan.current : el.scrollLeft;
    const incar = dari + arah * el.clientWidth * 0.8;
    // Berhenti tepat di tepi kartu supaya scroll snap tidak menyentak di akhir.
    const tepi = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft) - el.scrollLeft;
    const posisi = Array.from(el.children, (li) => li.getBoundingClientRect().left - tepi);
    const dekat = posisi.reduce((a, b) => (Math.abs(b - incar) < Math.abs(a - incar) ? b : a), 0);
    tujuan.current = gsap.utils.clamp(0, el.scrollWidth - el.clientWidth, Math.round(dekat));

    gsap.killTweensOf(el);
    if (window.matchMedia(MEDIA.reduksi).matches) {
      el.scrollLeft = tujuan.current;
      return;
    }
    const pulihkan = () => (el.style.scrollSnapType = "");
    el.style.scrollSnapType = "none";
    gsap.to(el, {
      scrollTo: { x: tujuan.current, autoKill: true },
      duration: 0.9,
      ease: "power3.inOut",
      onComplete: pulihkan,
      onInterrupt: pulihkan,
    });
  });
  const panah = "grid size-9 cursor-pointer place-content-center rounded-kartu bg-tombol hover:bg-aktif";

  return (
    <section aria-label={judul}>
      <Muncul arah="kiri">
        <div className="flex items-center gap-4 px-(--tepi)">
          <h2 className="text-rak">{judul}</h2>
          {kepala}
          <div className="ml-auto hidden gap-2 md:[@media(hover:hover)]:flex">
            <button type="button" onClick={() => geser(-1)} aria-label={`Geser ${judul} ke kiri`} className={panah}>
              <ChevronLeft aria-hidden size={20} />
            </button>
            <button type="button" onClick={() => geser(1)} aria-label={`Geser ${judul} ke kanan`} className={panah}>
              <ChevronRight aria-hidden size={20} />
            </button>
          </div>
        </div>
      </Muncul>
      <ul
        ref={daftar}
        className={`flex scroll-px-(--tepi) gap-(--jarak-kartu) overflow-x-auto overflow-y-hidden px-(--tepi) py-3 [scrollbar-width:none] ${bebas ? "" : "snap-x snap-mandatory"}`}
      >
        {children}
      </ul>
    </section>
  );
}
