import type { Ketersediaan } from "@/lib/tmdb/types";

export type Tombol =
  | { jenis: "tonton"; href: string }
  | { jenis: "layanan"; ketersediaan: Ketersediaan }
  | { jenis: "trailer"; youtube: string }
  | { jenis: "tidak-ada" };

export const LABEL_TOMBOL: Record<Tombol["jenis"], string> = {
  tonton: "Tonton sekarang",
  layanan: "Lihat layanan",
  trailer: "Tonton trailer",
  "tidak-ada": "Belum tersedia",
};

export function adaLayanan(k: Ketersediaan) {
  return [k.gratis, k.langganan, k.sewa, k.beli].some((d) => d.length > 0);
}

/** Aturan tunggal tombol utama: dicek berurutan, yang pertama cocok dipakai. */
export function tentukanTombol(input: {
  hrefTonton: string | null;
  ketersediaan: Ketersediaan;
  trailerYoutube: string | null;
}): Tombol {
  if (input.hrefTonton) return { jenis: "tonton", href: input.hrefTonton };
  if (adaLayanan(input.ketersediaan)) return { jenis: "layanan", ketersediaan: input.ketersediaan };
  if (input.trailerYoutube) return { jenis: "trailer", youtube: input.trailerYoutube };
  return { jenis: "tidak-ada" };
}
