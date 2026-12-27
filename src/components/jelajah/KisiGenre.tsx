"use client";

import { useRef } from "react";
import { useMuncul, useSaring } from "@/lib/gsap/interaksi";
import { UbinGenre } from "./UbinGenre";

type Ubin = { id: number; href: string; nama: string; gambar: string | null };

export function KisiGenre({ daftar }: { daftar: Ubin[] }) {
  const wadah = useRef<HTMLUListElement>(null);
  useMuncul(wadah);
  // Genre yang ada di Film dan Serial sekaligus meluncur ke tempat barunya.
  const tampil = useSaring(wadah, daftar, (g) => String(g.id));

  return (
    <ul ref={wadah} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-6">
      {tampil.map((g) => (
        <li key={g.id} data-flip-id={g.id}>
          <UbinGenre href={g.href} nama={g.nama} gambar={g.gambar} />
        </li>
      ))}
    </ul>
  );
}
