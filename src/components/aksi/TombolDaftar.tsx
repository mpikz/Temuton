"use client";

import { Check, Plus } from "lucide-react";
import { ubahDaftar, useDaftarSaya } from "@/lib/daftarSaya";
import type { JudulKartu } from "@/lib/tmdb/types";

export function TombolDaftar({ judul }: { judul: JudulKartu }) {
  const daftar = useDaftarSaya();
  const ada = !!daftar?.some((j) => j.id === judul.id && j.jenis === judul.jenis);
  return (
    <button
      type="button"
      onClick={() => ubahDaftar(judul)}
      aria-pressed={ada}
      aria-label={ada ? `Hapus ${judul.judul} dari My List` : `Tambahkan ${judul.judul} ke My List`}
      title="My List (tersimpan di perangkat ini)"
      className="grid size-12 shrink-0 cursor-pointer place-content-center rounded-kartu bg-tombol hover:bg-aktif"
    >
      {ada ? <Check aria-hidden size={22} className="text-aksen" /> : <Plus aria-hidden size={22} />}
    </button>
  );
}
