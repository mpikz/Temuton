"use client";

import { useRef } from "react";
import { useMuncul, useSaring } from "@/lib/gsap/interaksi";
import { Kartu } from "@/components/beranda/Kartu";
import type { JudulKartu } from "@/lib/tmdb/types";

type Props = { daftar: JudulKartu[]; kelompok?: string; halaman?: number };

export function GridKartu({ daftar, kelompok = "", halaman = 1 }: Props) {
  const wadah = useRef<HTMLUListElement>(null);
  useMuncul(wadah);
  const tampil = useSaring(wadah, daftar, (j) => `${j.jenis}-${j.id}`, { kelompok, halaman });

  return (
    <ul ref={wadah} className="grid grid-cols-3 max-[359px]:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-(--jarak-kartu)">
      {tampil.map((j) => (
        <li key={`${j.jenis}-${j.id}`} data-flip-id={`${j.jenis}-${j.id}`}>
          <Kartu judul={j} />
        </li>
      ))}
    </ul>
  );
}
