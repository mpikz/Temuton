import "server-only";
import { hariIni } from "@/lib/tanggal";
import { adaSupabase, db } from "@/lib/supabase/layanan";
import { ambilDetail, ambilJudulLokal } from "@/lib/tmdb/queries";
import type { Jenis, Judul } from "@/lib/tmdb/types";
import { UUID } from "@/lib/video/jalur";

export type VideoTayang = {
  id: string;
  jenis: Jenis;
  tmdb_id: number;
  musim: number | null;
  episode: number | null;
  judul: string;
};

const KOLOM = "id, jenis, tmdb_id, musim, episode, judul";

// Semua fungsi di sini gagal tertutup: bila database bermasalah, tidak ada yang bisa diputar.
async function tayang(saring: Partial<Record<"id" | "jenis" | "tmdb_id", string | number>> = {}): Promise<VideoTayang[]> {
  if (!adaSupabase()) return [];
  const { data, error } = await db().from("video_tayang").select(KOLOM).match(saring).order("musim").order("episode");
  if (error) return [];
  return data as VideoTayang[];
}

export async function videoTayang(id: string) {
  return UUID.test(id) ? ((await tayang({ id }))[0] ?? null) : null;
}

/** Semua episode yang tayang untuk satu serial. */
export const episodeTayang = (tmdbId: number) => tayang({ jenis: "serial", tmdb_id: tmdbId });

/** Video pertama yang tayang untuk judul ini (serial: episode paling awal). */
export async function videoUntukJudul(jenis: Jenis, tmdbId: number) {
  return (await tayang({ jenis, tmdb_id: tmdbId }))[0] ?? null;
}

/** Wilayah gabungan dari izin yang berlaku hari ini. */
export async function wilayahIzin(videoId: string): Promise<string[]> {
  const hari = hariIni();
  const { data } = await db()
    .from("izin")
    .select("wilayah")
    .eq("video_id", videoId)
    .is("dicabut", null)
    .lte("mulai", hari)
    .gte("berakhir", hari);
  return (data ?? []).flatMap((i) => i.wilayah as string[]);
}

/** Judul dengan izin putar aktif, untuk rak "Bisa ditonton di sini". */
export async function ambilJudulBerizin(): Promise<Judul[]> {
  const daftar = await tayang();
  // Mode katalog lokal (tanpa Supabase): semua film di film.db bisa diputar lewat stream backend.
  if (!daftar.length) return ambilJudulLokal(12);
  const unik = new Map(daftar.map((v) => [`${v.jenis}-${v.tmdb_id}`, v]));
  const hasil = await Promise.allSettled([...unik.values()].map((v) => ambilDetail(v.jenis, v.tmdb_id)));
  return hasil.flatMap((h) => (h.status === "fulfilled" && h.value.backdrop ? [h.value] : []));
}
