import "server-only";
import { GalatTmdb, tmdb, type Opsi } from "./client";
import { gabungCadangan, keDetail, keJudul, keLayanan, perluCadangan } from "./normalize";
import type { Detail, Episode, Halaman, Jenis, Judul, PerJenis, Layanan, MentahDetail, MentahJudul, MentahLayanan } from "./types";

const jalur = (jenis: Jenis) => (jenis === "film" ? "movie" : "tv");

/** Ambil daftar id-ID; bila ada yang belum diterjemahkan, isi dari en-US. */
async function daftarHalaman(path: string, jenis: Jenis, params?: Opsi["params"]) {
  const utama = await tmdb<Halaman<MentahJudul>>(path, { params });
  let hasil = utama.results;

  if (hasil.some(perluCadangan)) {
    // Kegagalan cadangan tidak boleh menggagalkan daftar utama.
    const cadangan = await tmdb<Halaman<MentahJudul>>(path, { params, bahasa: "en-US" }).catch(() => null);
    const peta = new Map(cadangan?.results.map((r) => [r.id, r]));
    hasil = hasil.map((r) => gabungCadangan(r, peta.get(r.id)));
  }

  return {
    hasil: hasil.map((r) => keJudul(r, jenis)).filter((j) => j.backdrop && j.judul),
    // TMDB hanya melayani sampai halaman 500.
    totalHalaman: Math.min(utama.total_pages ?? 1, 500),
  };
}

const daftar = async (path: string, jenis: Jenis, params?: Opsi["params"]) =>
  (await daftarHalaman(path, jenis, params)).hasil;

export function ambilJelajah(jenis: Jenis, params: Opsi["params"]) {
  return daftarHalaman(`/discover/${jalur(jenis)}`, jenis, params);
}

export async function ambilGenre(jenis: Jenis): Promise<{ id: number; nama: string }[]> {
  const path = `/genre/${jalur(jenis)}/list`;
  type Jawaban = { genres: { id: number; name: string | null }[] };
  const opsi = { revalidate: 60 * 60 * 24 };
  const utama = await tmdb<Jawaban>(path, opsi);
  const en = utama.genres.some((g) => !g.name)
    ? await tmdb<Jawaban>(path, { ...opsi, bahasa: "en-US" }).catch(() => null)
    : null;
  return utama.genres.map((g) => ({ id: g.id, nama: g.name || en?.genres.find((x) => x.id === g.id)?.name || "Lainnya" }));
}

export type Orang = { id: number; nama: string; foto: string | null };

export async function cari(q: string): Promise<{ film: Judul[]; serial: Judul[]; pemeran: Orang[] }> {
  type Hasil = MentahJudul & { profile_path?: string | null };
  const { results } = await tmdb<Halaman<Hasil>>("/search/multi", { params: { query: q }, revalidate: 600 });
  const judul = (tipe: string, jenis: Jenis) =>
    results.filter((r) => r.media_type === tipe).map((r) => keJudul(r, jenis)).filter((j) => j.judul).slice(0, 6);
  return {
    film: judul("movie", "film"),
    serial: judul("tv", "serial"),
    pemeran: results
      .filter((r) => r.media_type === "person" && r.name)
      .slice(0, 6)
      .map((r) => ({ id: r.id, nama: r.name!, foto: r.profile_path ?? null })),
  };
}

export async function ambilPemeran(id: number): Promise<Orang & { karya: Judul[] }> {
  if (!Number.isInteger(id) || id <= 0) throw new GalatTmdb("tidak-ditemukan", "ID pemeran tidak sah.");
  const p = await tmdb<{ id: number; name: string; profile_path: string | null; combined_credits?: { cast?: MentahJudul[] } }>(
    `/person/${id}`,
    { params: { append_to_response: "combined_credits" } },
  );
  const karya = (p.combined_credits?.cast ?? [])
    .filter((k) => k.media_type === "movie" || k.media_type === "tv")
    .map((k) => keJudul(k, k.media_type === "movie" ? "film" : "serial"))
    .filter((j) => j.backdrop && j.judul)
    .sort((a, b) => b.popularitas - a.popularitas);
  const unik = [...new Map(karya.map((j) => [`${j.jenis}-${j.id}`, j])).values()];
  return { id: p.id, nama: p.name, foto: p.profile_path, karya: unik.slice(0, 40) };
}

const menurutPopularitas = (...daftarJudul: Judul[][]) =>
  daftarJudul.flat().sort((a, b) => b.popularitas - a.popularitas);

export async function ambilTop10(): Promise<PerJenis> {
  const [film, serial] = await Promise.all([daftar("/movie/popular", "film"), daftar("/tv/popular", "serial")]);
  return {
    semua: menurutPopularitas(film, serial).slice(0, 10),
    film: film.slice(0, 10),
    serial: serial.slice(0, 10),
  };
}

export function ambilTrending(jenis: Jenis): Promise<Judul[]> {
  return daftar(`/trending/${jalur(jenis)}/week`, jenis);
}

/** Lima film trending beserta detailnya (logo judul, usia, trailer). */
export async function ambilHero(): Promise<Detail[]> {
  const film = (await ambilTrending("film")).filter((j) => j.sinopsis).slice(0, 5);
  const hasil = await Promise.allSettled(film.map((f) => ambilDetail("film", f.id)));
  return hasil.flatMap((h) => (h.status === "fulfilled" && h.value.backdrop ? [h.value] : []));
}

export function ambilFilmIndonesia(): Promise<Judul[]> {
  return daftar("/discover/movie", "film", { with_origin_country: "ID", sort_by: "popularity.desc" });
}

export async function ambilAnime(): Promise<Judul[]> {
  const params = {
    with_genres: 16,
    without_genres: "10762",
    with_original_language: "ja",
    "vote_count.gte": 50,
    sort_by: "popularity.desc",
  };
  const [serial, film] = await Promise.all([
    daftar("/discover/tv", "serial", params),
    daftar("/discover/movie", "film", params),
  ]);
  return menurutPopularitas(serial, film).slice(0, 20);
}

export function ambilKDrama(): Promise<Judul[]> {
  return daftar("/discover/tv", "serial", {
    with_origin_country: "KR",
    with_original_language: "ko",
    with_genres: 18,
    sort_by: "popularity.desc",
  });
}

export function ambilKMovie(): Promise<Judul[]> {
  return daftar("/discover/movie", "film", {
    with_origin_country: "KR",
    with_original_language: "ko",
    sort_by: "popularity.desc",
  });
}

export function ambilJDrama(): Promise<Judul[]> {
  return daftar("/discover/tv", "serial", {
    with_origin_country: "JP",
    with_original_language: "ja",
    with_genres: 18,
    without_genres: "16",
    sort_by: "popularity.desc",
  });
}

export function ambilCDrama(): Promise<Judul[]> {
  return daftar("/discover/tv", "serial", {
    with_origin_country: "CN",
    with_original_language: "zh",
    with_genres: 18,
    without_genres: "16",
    sort_by: "popularity.desc",
  });
}

export function ambilPinoyMovie(): Promise<Judul[]> {
  return daftar("/discover/movie", "film", {
    with_origin_country: "PH",
    sort_by: "popularity.desc",
  });
}

/** Layanan yang beroperasi di Indonesia, urut menurut prioritas TMDB untuk wilayah ID. */
export async function ambilLayanan(): Promise<Layanan[]> {
  const opsi = { revalidate: 60 * 60 * 24 };
  const [film, serial] = await Promise.all([
    tmdb<{ results: MentahLayanan[] }>("/watch/providers/movie", opsi),
    tmdb<{ results: MentahLayanan[] }>("/watch/providers/tv", opsi),
  ]);
  const unik = new Map([...film.results, ...serial.results].map((l) => [l.provider_id, l]));
  const prioritas = (l: MentahLayanan) => l.display_priorities?.ID ?? l.display_priority ?? 999;
  return [...unik.values()].sort((a, b) => prioritas(a) - prioritas(b)).map(keLayanan);
}

export async function ambilDetail(jenis: Jenis, id: number): Promise<Detail> {
  if (!Number.isInteger(id) || id <= 0) throw new GalatTmdb("tidak-ditemukan", "ID judul tidak sah.");

  const path = `/${jalur(jenis)}/${id}`;
  const tambahan =
    jenis === "film"
      ? "videos,images,credits,similar,release_dates,watch/providers"
      : "videos,images,aggregate_credits,similar,content_ratings,watch/providers";
  const params = {
    append_to_response: tambahan,
    include_video_language: "id,en,null",
    include_image_language: "id,en,null",
  };

  let mentah = await tmdb<MentahDetail>(path, { params });
  if (perluCadangan(mentah)) {
    const cadangan = await tmdb<MentahDetail>(path, { bahasa: "en-US" }).catch(() => undefined);
    mentah = gabungCadangan(mentah, cadangan);
  }
  return keDetail(mentah, jenis);
}

type MentahEpisode = {
  episode_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string | null;
  runtime: number | null;
};

export async function ambilEpisode(idSerial: number, nomorMusim: number): Promise<Episode[]> {
  const path = `/tv/${idSerial}/season/${nomorMusim}`;
  const utama = await tmdb<{ episodes: MentahEpisode[] }>(path);
  // TMDB memberi nama generik ("Episode 3") bila belum diterjemahkan.
  const generik = (e: MentahEpisode) => !e.name || /^Episode \d+$/i.test(e.name);
  const cadangan = utama.episodes.some((e) => !e.overview || !e.still_path || generik(e))
    ? await tmdb<{ episodes: MentahEpisode[] }>(path, { bahasa: "en-US" }).catch(() => null)
    : null;
  const peta = new Map(cadangan?.episodes.map((e) => [e.episode_number, e]));

  return utama.episodes.map((e) => {
    const en = peta.get(e.episode_number);
    return {
      nomor: e.episode_number,
      nama: (generik(e) && en?.name) || e.name,
      sinopsis: e.overview || en?.overview || "",
      gambar: e.still_path || en?.still_path || null,
      tanggalTayang: e.air_date,
      durasi: e.runtime,
    };
  });
}
