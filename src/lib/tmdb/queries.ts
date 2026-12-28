import "server-only";
import type { Detail, Episode, Jenis, Judul, Layanan, PerJenis } from "./types";
import * as lokal from "./queriesLokal";
import * as tmdb from "./queriesTmdb";

export type { Orang } from "./queriesTmdb";

/**
 * Bila kunci TMDB diisi, katalog diambil dari TMDB (perilaku lama).
 * Bila tidak, katalog diambil dari film.db lewat backend Python (KATALOG_API).
 */
const pakaiTmdb = () => !!(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);

export const ambilJelajah: typeof tmdb.ambilJelajah = (...a) =>
  pakaiTmdb() ? tmdb.ambilJelajah(...a) : lokal.ambilJelajah(...a);

export const ambilGenre: typeof tmdb.ambilGenre = (...a) => (pakaiTmdb() ? tmdb.ambilGenre(...a) : lokal.ambilGenre(...a));

export const cari: typeof tmdb.cari = (...a) => (pakaiTmdb() ? tmdb.cari(...a) : lokal.cari(...a));

export const ambilPemeran: typeof tmdb.ambilPemeran = (...a) =>
  pakaiTmdb() ? tmdb.ambilPemeran(...a) : lokal.ambilPemeran(...a);

export const ambilTop10: typeof tmdb.ambilTop10 = (...a) => (pakaiTmdb() ? tmdb.ambilTop10(...a) : lokal.ambilTop10(...a));

export const ambilTrending: typeof tmdb.ambilTrending = (...a) =>
  pakaiTmdb() ? tmdb.ambilTrending(...a) : lokal.ambilTrending(...a);

export const ambilHero: typeof tmdb.ambilHero = (...a) => (pakaiTmdb() ? tmdb.ambilHero(...a) : lokal.ambilHero(...a));

export const ambilFilmIndonesia: typeof tmdb.ambilFilmIndonesia = (...a) =>
  pakaiTmdb() ? tmdb.ambilFilmIndonesia(...a) : lokal.ambilFilmIndonesia(...a);

export const ambilAnime: typeof tmdb.ambilAnime = (...a) => (pakaiTmdb() ? tmdb.ambilAnime(...a) : lokal.ambilAnime(...a));

export const ambilKDrama: typeof tmdb.ambilKDrama = (...a) =>
  pakaiTmdb() ? tmdb.ambilKDrama(...a) : lokal.ambilKDrama(...a);

export const ambilKMovie: typeof tmdb.ambilKMovie = (...a) =>
  pakaiTmdb() ? tmdb.ambilKMovie(...a) : lokal.ambilKMovie(...a);

export const ambilJDrama: typeof tmdb.ambilJDrama = (...a) =>
  pakaiTmdb() ? tmdb.ambilJDrama(...a) : lokal.ambilJDrama(...a);

export const ambilCDrama: typeof tmdb.ambilCDrama = (...a) =>
  pakaiTmdb() ? tmdb.ambilCDrama(...a) : lokal.ambilCDrama(...a);

export const ambilPinoyMovie: typeof tmdb.ambilPinoyMovie = (...a) =>
  pakaiTmdb() ? tmdb.ambilPinoyMovie(...a) : lokal.ambilPinoyMovie(...a);

export const ambilLayanan: typeof tmdb.ambilLayanan = (...a) =>
  pakaiTmdb() ? tmdb.ambilLayanan(...a) : lokal.ambilLayanan(...a);

export const ambilDetail: typeof tmdb.ambilDetail = (...a) => (pakaiTmdb() ? tmdb.ambilDetail(...a) : lokal.ambilDetail(...a));

export const ambilEpisode: typeof tmdb.ambilEpisode = (...a) =>
  pakaiTmdb() ? tmdb.ambilEpisode(...a) : lokal.ambilEpisode(...a);

/** Hanya bermakna di mode lokal; mode TMDB memakai video berizin di Supabase. */
export async function ambilJudulLokal(batas = 12): Promise<Judul[]> {
  return pakaiTmdb() ? [] : lokal.ambilUntukDitonton(batas);
}

/** Jumlah kartu per halaman daftar. 60 habis dibagi 2–6, jadi baris terakhir kisi penuh. */
export const PER_HALAMAN = 60;
const PER_SUMBER = 20;

/** Satu halaman berisi 60 judul, dirangkai dari halaman sumber yang masing-masing 20. */
export async function ambilJelajahBanyak(jenis: Jenis, params: NonNullable<Parameters<typeof tmdb.ambilJelajah>[1]>, halaman = 1) {
  const awal = (halaman - 1) * PER_HALAMAN;
  const pertama = Math.floor(awal / PER_SUMBER) + 1;
  const kepala = await ambilJelajah(jenis, { ...params, page: pertama });
  // TMDB hanya melayani sampai halaman 500.
  // Satu halaman sumber cadangan, karena judul tanpa gambar dibuang dari hasil TMDB.
  const akhir = Math.min(Math.ceil((awal + PER_HALAMAN) / PER_SUMBER) + 1, kepala.totalHalaman, 500);
  const sisa = await Promise.all(
    Array.from({ length: Math.max(0, akhir - pertama) }, (_, i) => ambilJelajah(jenis, { ...params, page: pertama + 1 + i })),
  );
  // Urutan popularitas bisa bergeser di antara permintaan, jadi judul ganda dibuang.
  const semua = [...new Map([kepala, ...sisa].flatMap((h) => h.hasil).map((j) => [j.id, j])).values()];
  const lewati = awal % PER_SUMBER;
  const habis = akhir >= kepala.totalHalaman && semua.length <= lewati + PER_HALAMAN;
  return {
    hasil: semua.slice(lewati, lewati + PER_HALAMAN),
    totalHalaman: habis ? halaman : Math.ceil((kepala.totalHalaman * PER_SUMBER) / PER_HALAMAN),
  };
}

// Tipe-tipe ini dipakai pemanggil untuk anotasi.
export type { Detail, Episode, Jenis, Layanan, PerJenis };
