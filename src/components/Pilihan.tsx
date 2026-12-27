"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA } from "@/lib/gsap/motion";

type Props = {
  label: string;
  nilai: string;
  opsi: (readonly [string, string])[];
  onUbah: (nilai: string) => void;
  /** Jumlah kolom panel; daftar panjang lebih ringkas sebagai kisi. */
  kolom?: 1 | 2 | 4;
  disorot?: boolean;
  /** Hanya memudar, tanpa geser (kontrol pemutar). */
  pudar?: boolean;
};

const LEBAR = { 1: 232, 2: 360, 4: 304 } as const;
const KISI = { 1: "grid-cols-1", 2: "grid-cols-2", 4: "grid-cols-4" } as const;

/**
 * Dropdown bergaya sendiri di atas Popover API: panel berada di lapisan teratas sehingga
 * tidak terpotong deretan yang bisa digeser, dan tertutup lewat Esc atau klik di luar.
 */
export function Pilihan({ label, nilai, opsi, onUbah, kolom = 1, disorot, pudar }: Props) {
  const id = useId();
  const tombol = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [buka, setBuka] = useState(false);
  const [adaLanjutan, setAdaLanjutan] = useState(false);
  const { contextSafe } = useGSAP({ scope: panel });
  const terpilih = opsi.find(([v]) => v === nilai)?.[1] ?? "";

  const tempatkan = () => {
    const t = tombol.current!.getBoundingClientRect();
    const p = panel.current!;
    const lebar = Math.min(LEBAR[kolom], window.innerWidth - 16);
    // Sisakan ruang bilah menu bawah di ponsel.
    const bawah = window.matchMedia(MEDIA.ponsel).matches ? 88 : 16;
    p.style.width = `${lebar}px`;
    p.style.left = `${Math.max(8, Math.min(t.left, window.innerWidth - lebar - 8))}px`;
    // Buka ke atas bila ruang di bawah tidak cukup, misalnya di kontrol pemutar.
    const ruangBawah = window.innerHeight - t.bottom - 8 - bawah;
    const ruangAtas = t.top - 16;
    const keAtas = Math.ceil(opsi.length / kolom) * 44 + 16 > ruangBawah && ruangAtas > ruangBawah;
    p.style.top = keAtas ? "auto" : `${t.bottom + 8}px`;
    p.style.bottom = keAtas ? `${window.innerHeight - t.top + 8}px` : "auto";
    p.style.maxHeight = `${Math.max(120, keAtas ? ruangAtas : ruangBawah)}px`;
  };

  const cekLanjutan = () => {
    const p = panel.current!;
    setAdaLanjutan(p.scrollTop + p.clientHeight < p.scrollHeight - 4);
  };

  const masuk = contextSafe(() => {
    const reduksi = window.matchMedia(MEDIA.reduksi).matches;
    gsap.fromTo(
      panel.current,
      { opacity: 0, y: reduksi || pudar ? 0 : -8 },
      { opacity: 1, y: 0, duration: DURASI.cepat },
    );
  });

  // Panel berposisi tetap, jadi ditutup bila halaman digeser atau diubah ukurannya.
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: Event) => {
      if (e.target !== panel.current) panel.current?.hidePopover();
    };
    window.addEventListener("scroll", tutup, true);
    window.addEventListener("resize", tutup);
    return () => {
      window.removeEventListener("scroll", tutup, true);
      window.removeEventListener("resize", tutup);
    };
  }, [buka]);

  const pindah = (e: React.KeyboardEvent) => {
    const butir = Array.from(panel.current!.querySelectorAll<HTMLButtonElement>("[role=option]"));
    const i = butir.indexOf(document.activeElement as HTMLButtonElement);
    const langkah: Record<string, number> = { ArrowUp: -kolom, ArrowDown: kolom, ArrowLeft: -1, ArrowRight: 1 };
    let tujuan: number;
    if (e.key === "Home") tujuan = 0;
    else if (e.key === "End") tujuan = butir.length - 1;
    else if (e.key in langkah) tujuan = Math.min(Math.max(i + langkah[e.key], 0), butir.length - 1);
    else {
      if (e.key === "Tab") panel.current!.hidePopover();
      return;
    }
    e.preventDefault();
    butir[tujuan]?.focus();
  };

  return (
    <>
      <button
        ref={tombol}
        type="button"
        popoverTarget={id}
        aria-haspopup="listbox"
        aria-expanded={buka}
        className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm ${disorot || buka ? "border-teks/60 bg-aktif" : "border-teks/10 bg-tombol hover:bg-aktif"}`}
      >
        <span className="text-teks/75">{label}</span>
        <span className="max-w-44 truncate font-semibold">{terpilih}</span>
        <ChevronDown aria-hidden size={16} className={`text-teks/75 ${buka ? "rotate-180" : ""}`} />
      </button>

      <div
        ref={panel}
        id={id}
        popover="auto"
        onBeforeToggle={(e) => e.newState === "open" && tempatkan()}
        onToggle={(e) => {
          const terbuka = e.newState === "open";
          setBuka(terbuka);
          if (!terbuka) return;
          masuk();
          const awal = panel.current!.querySelector<HTMLElement>("[aria-selected=true]");
          awal?.focus();
          cekLanjutan();
        }}
        onScroll={cekLanjutan}
        onKeyDown={pindah}
        className={`inset-auto m-0 overflow-y-auto rounded-2xl border border-teks/10 bg-tint p-2 text-teks shadow-2xl shadow-black/60 [scrollbar-width:none] ${adaLanjutan ? "[mask-image:linear-gradient(to_bottom,black_85%,transparent)]" : ""}`}
      >
        <div role="listbox" aria-label={label} className={`grid gap-1 ${KISI[kolom]}`}>
          {opsi.map(([v, teks]) => {
            const aktif = v === nilai;
            return (
              <button
                key={v}
                type="button"
                role="option"
                aria-selected={aktif}
                tabIndex={aktif ? 0 : -1}
                onClick={() => {
                  panel.current!.hidePopover();
                  tombol.current!.focus();
                  if (!aktif) onUbah(v);
                }}
                // Pilihan "Semua" (nilai kosong) selalu selebar panel.
                className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-kartu px-3 text-left text-sm -outline-offset-2 ${v === "" ? "col-span-full" : ""} ${kolom === 4 && v !== "" ? "justify-center tabular-nums" : "justify-between"} ${aktif ? "bg-aktif font-semibold text-teks" : "text-teks-2 hover:bg-aktif hover:text-teks"}`}
              >
                <span className="truncate">{teks}</span>
                {aktif && (kolom !== 4 || v === "") && <Check aria-hidden size={16} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
