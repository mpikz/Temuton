import { hariIni } from "@/lib/tanggal";
import type { Jenis } from "@/lib/tmdb/types";

export const URUTAN = [
  ["populer", "Populer"],
  ["terbaru", "Terbaru"],
  ["rating", "Rating tertinggi"],
] as const;

export const NEGARA = [
  ["ID", "Indonesia"],
  ["US", "Amerika Serikat"],
  ["KR", "Korea Selatan"],
  ["JP", "Jepang"],
  ["CN", "Tiongkok"],
  ["PH", "Filipina"],
  ["IN", "India"],
  ["TH", "Thailand"],
  ["MY", "Malaysia"],
  ["GB", "Inggris"],
  ["FR", "Prancis"],
] as const;

/** Batas suara agar "Rating tertinggi" tidak diisi judul dengan segelintir penilai. */
export const MIN_SUARA = 200;

export type Filter = {
  jenis: Jenis;
  urut: (typeof URUTAN)[number][0];
  genre?: string;
  tahun?: string;
  negara?: string;
  layanan?: string;
  halaman: number;
};

type Kueri = Record<string, string | string[] | undefined>;

/** Nilai dari URL yang tidak sah diabaikan. */
export function bacaFilter(kueri: Kueri, jenisTetap?: Jenis): Filter {
  const satu = (k: string) => (typeof kueri[k] === "string" ? (kueri[k] as string) : undefined);
  const cocok = (k: string, pola: RegExp) => (pola.test(satu(k) ?? "") ? satu(k) : undefined);
  const halaman = Number(cocok("halaman", /^\d{1,3}$/) ?? 1);
  return {
    jenis: jenisTetap ?? (satu("jenis") === "serial" ? "serial" : "film"),
    urut: URUTAN.find(([u]) => u === satu("urut"))?.[0] ?? "populer",
    genre: cocok("genre", /^\d{1,6}$/),
    tahun: cocok("tahun", /^(19|20)\d{2}$/),
    negara: NEGARA.find(([kode]) => kode === satu("negara"))?.[0],
    layanan: cocok("layanan", /^\d{1,6}$/),
    halaman: Math.min(Math.max(halaman, 1), 500),
  };
}

export function parameterTmdb(f: Filter, sekarang = new Date()) {
  const film = f.jenis === "film";
  const tanggal = film ? "primary_release_date" : "first_air_date";
  return {
    page: f.halaman,
    sort_by: f.urut === "rating" ? "vote_average.desc" : f.urut === "terbaru" ? `${tanggal}.desc` : "popularity.desc",
    "vote_count.gte": f.urut === "rating" ? MIN_SUARA : undefined,
    [`${tanggal}.lte`]: f.urut === "terbaru" ? hariIni(sekarang) : undefined,
    with_genres: f.genre,
    [film ? "primary_release_year" : "first_air_date_year"]: f.tahun,
    with_origin_country: f.negara,
    with_watch_providers: f.layanan,
  };
}
