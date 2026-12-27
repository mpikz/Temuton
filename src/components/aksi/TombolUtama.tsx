"use client";

import { ExternalLink, ListVideo, Play, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import { LABEL_TOMBOL, type Tombol } from "@/lib/tombol";
import type { Ketersediaan } from "@/lib/tmdb/types";

const GAYA = "flex min-h-12 w-full items-center justify-center gap-2 rounded-kartu px-6 py-3 text-aksi md:w-auto";
const AKTIF = `${GAYA} cursor-pointer bg-aksen text-latar hover:bg-aksen/85`;

type Props = { tombol: Tombol; judul: string; onBuka?: (buka: boolean) => void };

export function TombolUtama({ tombol, judul, onBuka }: Props) {
  const [buka, setBuka] = useState(false);
  const atur = (nilai: boolean) => {
    setBuka(nilai);
    onBuka?.(nilai);
  };
  const label = LABEL_TOMBOL[tombol.jenis];

  if (tombol.jenis === "tonton") {
    return (
      <Link href={tombol.href} className={AKTIF}>
        <Play aria-hidden size={20} />
        {label}
      </Link>
    );
  }
  if (tombol.jenis === "tidak-ada") {
    return (
      <button type="button" disabled className={`${GAYA} cursor-not-allowed bg-tombol text-teks-2`}>
        {label}
      </button>
    );
  }
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => atur(true)} className={AKTIF}>
        {tombol.jenis === "layanan" ? <ListVideo aria-hidden size={20} /> : <Play aria-hidden size={20} />}
        {label}
      </button>
      {buka &&
        (tombol.jenis === "layanan" ? (
          <PanelLayanan judul={judul} data={tombol.ketersediaan} onTutup={() => atur(false)} />
        ) : (
          <DialogTrailer judul={judul} youtube={tombol.youtube} onTutup={() => atur(false)} />
        ))}
    </>
  );
}

const bukaModal = (d: HTMLDialogElement | null) => {
  if (d && !d.open) d.showModal();
};

function DialogTrailer({ judul, youtube, onTutup }: { judul: string; youtube: string; onTutup: () => void }) {
  // Tanpa animasi: pemutar YouTube tidak boleh dianimasikan atau ditutupi.
  return (
    <dialog
      ref={bukaModal}
      onClose={onTutup}
      aria-label={`Trailer ${judul}`}
      className="m-auto w-[min(96vw,960px)] max-w-none rounded-kartu bg-tint p-3 text-teks backdrop:bg-black/85"
    >
      <form method="dialog" className="mb-3 flex items-center justify-between gap-3">
        <h2 className="truncate text-rak">{judul}</h2>
        <button aria-label="Tutup trailer" className="grid size-10 shrink-0 cursor-pointer place-content-center rounded-kartu bg-tombol hover:bg-aktif">
          <X aria-hidden size={20} />
        </button>
      </form>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0&hl=id&playsinline=1`}
        title={`Trailer ${judul}`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className="aspect-video min-h-50 w-full"
      />
    </dialog>
  );
}

const KELOMPOK = [
  ["gratis", "Gratis"],
  ["langganan", "Langganan"],
  ["sewa", "Sewa"],
  ["beli", "Beli"],
] as const;

/** Geser dari kanan di desktop, dari bawah di ponsel. */
function PanelLayanan({ judul, data, onTutup }: { judul: string; data: Ketersediaan; onTutup: () => void }) {
  const scope = useRef<HTMLDialogElement>(null);
  const arah = () => {
    if (window.matchMedia(MEDIA.reduksi).matches) return { opacity: 0, duration: DURASI.cepat };
    const ponsel = window.matchMedia(MEDIA.ponsel).matches;
    return { ...(ponsel ? { yPercent: 100 } : { xPercent: 100 }), duration: DURASI.sedang };
  };

  const { contextSafe } = useGSAP(
    () => {
      bukaModal(scope.current);
      gsap.from(scope.current, arah());
    },
    { scope },
  );

  const tutup = contextSafe(() => {
    gsap.to(scope.current, { ...arah(), ease: "power2.in", onComplete: () => scope.current?.close() });
  });

  return (
    <dialog
      ref={scope}
      onClose={onTutup}
      onCancel={(e) => {
        e.preventDefault();
        tutup();
      }}
      onClick={(e) => e.target === e.currentTarget && tutup()}
      aria-label={`Layanan untuk ${judul}`}
      className="fixed mt-auto mb-0 max-h-[80dvh] w-full max-w-none rounded-t-2xl bg-tint p-0 text-teks backdrop:bg-black/60 md:my-0 md:mr-0 md:ml-auto md:h-dvh md:max-h-none md:w-105 md:rounded-none"
    >
      <div className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-rak">Tersedia di</h2>
            <p className="text-sm text-teks-2">{judul}</p>
          </div>
          <button type="button" onClick={tutup} aria-label="Tutup panel" className="grid size-10 shrink-0 cursor-pointer place-content-center rounded-kartu bg-tombol hover:bg-aktif">
            <X aria-hidden size={20} />
          </button>
        </div>
        {KELOMPOK.map(
          ([kunci, nama]) =>
            data[kunci].length > 0 && (
              <section key={kunci}>
                <h3 className="mb-2 text-aksi text-teks-2">{nama}</h3>
                <ul className="space-y-2">
                  {data[kunci].map((l) => (
                    <li key={l.id}>
                      <a
                        href={data.tautan ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-kartu bg-tombol p-2 hover:bg-aktif"
                      >
                        {l.logo && <Image src={gambarTmdb(l.logo, "w92")} alt="" width={40} height={40} className="rounded-kartu" />}
                        <span className="flex-1">{l.nama}</span>
                        <ExternalLink aria-hidden size={18} className="text-teks-2" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ),
        )}
        <p className="text-sm text-teks-2">
          Data ketersediaan dari JustWatch. Tautan membuka halaman judul di TMDB yang memuat tautan ke tiap layanan.
        </p>
      </div>
    </dialog>
  );
}
