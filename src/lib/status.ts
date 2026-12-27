import "server-only";
import { videoUntukJudul } from "@/lib/izin";
import { tentukanTombol, type Tombol } from "@/lib/tombol";
import type { Detail } from "@/lib/tmdb/types";

/** Status ditentukan di server; dipakai hero, kartu, dan detail. */
export async function statusJudul(d: Detail): Promise<Tombol> {
  const video = await videoUntukJudul(d.jenis, d.id);
  return tentukanTombol({
    hrefTonton: video ? `/tonton/${video.id}` : null,
    ketersediaan: d.ketersediaan,
    trailerYoutube: d.trailerYoutube,
  });
}
