"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { belumRilis, formatTanggal } from "@/lib/tanggal";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Judul } from "@/lib/tmdb/types";
import { LABEL_TOMBOL } from "@/lib/tombol";
import { useStatus } from "./Kartu";
import { Rak } from "./Rak";

const kunci = (j: Judul) => `${j.jenis}-${j.id}`;

/**
 * Rak peringkat model accordion: satu kartu terbuka lebar (bawaan: nomor 1), sisanya ramping.
 * Lebar total rak tetap, jadi kartu yang disorot tidak pernah lari dari bawah kursor.
 */
export function RakAkordeon({ judul, daftar }: { judul: string; daftar: Judul[] }) {
  const [dipilih, setDipilih] = useState<string | null>(null);
  const terbuka = daftar.some((j) => kunci(j) === dipilih) ? dipilih : kunci(daftar[0]);

  return (
    <div onPointerLeave={(e) => e.pointerType === "mouse" && setDipilih(null)}>
      <Rak judul={judul} bebas>
        {daftar.map((j, i) => (
          <li
            key={kunci(j)}
            data-kartu
            className={`h-(--tinggi-top) shrink-0 transition-[width] duration-600 ease-[cubic-bezier(0.65,0,0.2,1)] ${
              terbuka === kunci(j) ? "w-[calc(var(--tinggi-top)*16/9)]" : "w-(--lebar-top-tutup)"
            }`}
          >
            <Butir judul={j} peringkat={i + 1} buka={terbuka === kunci(j)} onBuka={() => setDipilih(kunci(j))} />
          </li>
        ))}
      </Rak>
    </div>
  );
}

function Butir({ judul: j, peringkat, buka, onBuka }: { judul: Judul; peringkat: number; buka: boolean; onBuka: () => void }) {
  const { status, ambilStatus } = useStatus(j);
  const tanggal = status?.tanggalRilis ?? j.tanggalRilis;
  const segera = belumRilis(tanggal);
  const tahun = tanggal?.slice(0, 4);
  const sorot = () => {
    onBuka();
    ambilStatus();
  };

  return (
    <Link
      href={`/${j.jenis}/${j.id}`}
      aria-label={`Peringkat ${peringkat}: ${j.judul}${tahun ? ` (${tahun})` : ""}${segera ? `, segera ${formatTanggal(tanggal!)}` : ""}`}
      // Di layar sentuh, ketukan pertama hanya melebarkan kartu; Melebar melewati tautan ini.
      data-tahan={buka ? undefined : ""}
      className="relative block size-full overflow-hidden rounded-kartu bg-tint"
      onPointerEnter={(e) => e.pointerType === "mouse" && sorot()}
      // Hanya fokus papan ketik; fokus akibat ketukan tidak boleh langsung membuka halaman.
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && sorot()}
      onClick={(e) => {
        if (buka || !window.matchMedia("(hover: none)").matches) return;
        e.preventDefault();
        sorot();
      }}
    >
      {j.backdrop && (
        <Image src={gambarTmdb(j.backdrop)} alt="" fill sizes="(min-width: 1024px) 430px, (min-width: 768px) 340px, 285px" className="object-cover" />
      )}
      <span aria-hidden className={`absolute inset-0 bg-latar transition-opacity duration-500 ${buka ? "opacity-0" : "opacity-45"}`} />
      {segera && buka && (
        <span aria-hidden className="absolute top-2 right-2 rounded bg-latar/85 px-2 py-0.5 text-xs text-aksen">
          Segera · {formatTanggal(tanggal!)}
        </span>
      )}
      <span aria-hidden className="absolute top-0 left-0 rounded-br-kartu bg-latar/85 px-2.5 py-1 text-rak text-aksen">
        {peringkat}
      </span>
      {/* Lebarnya tetap selebar kartu terbuka supaya teks tidak terlipat ulang selama animasi. */}
      <span
        aria-hidden
        className={`absolute bottom-0 left-0 w-[calc(var(--tinggi-top)*16/9)] bg-gradient-to-t from-latar via-latar/80 to-transparent p-3 pt-10 transition-[opacity,translate] duration-500 ${
          buka ? "translate-y-0 opacity-100 delay-200" : "translate-y-3 opacity-0"
        }`}
      >
        <span className="block truncate text-aksi">{j.judul}</span>
        <span className="block text-xs text-teks-2">
          {[tahun, j.jenis === "film" ? "Film" : "Serial", j.jumlahSuara > 0 && `★ ${j.rating.toFixed(1)}`].filter(Boolean).join(" · ")}
        </span>
        {status && <span className="block text-xs font-semibold">{LABEL_TOMBOL[status.tombol]}</span>}
      </span>
    </Link>
  );
}
