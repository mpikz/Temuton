import "server-only";
import { videoUntukJudul } from "@/lib/izin";
import { tentukanTombol, type Tombol } from "@/lib/tombol";
import type { Detail } from "@/lib/tmdb/types";

/** Status ditentukan di server; dipakai hero, kartu, dan detail. */
export async function statusJudul(d: Detail): Promise<Tombol> {
  const video = await videoUntukJudul(d.jenis, d.id);
  const musimAwal = d.musim.find((m) => m.nomor > 0)?.nomor ?? 1;
  // Tanpa video berizin di Supabase, film dan serial diputar lewat pemutar embed (/tonton/...).
  const hrefTonton = video
    ? `/tonton/${video.id}`
    : d.jenis === "serial"
      ? `/tonton/serial-${d.id}-${musimAwal}-1`
      : `/tonton/film-${d.id}`;
  return tentukanTombol({
    hrefTonton,
    ketersediaan: d.ketersediaan,
    trailerYoutube: d.trailerYoutube,
  });
}
