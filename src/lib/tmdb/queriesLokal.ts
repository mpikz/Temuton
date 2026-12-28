import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { GalatTmdb, type Opsi } from "./client";
import { keDetail } from "./normalize";
import type { MentahDetail, MentahJudul, Detail, Episode, Jenis, Judul, Ketersediaan, Layanan, PerJenis } from "./types";

/**
 * Katalog lokal: membaca film.db lewat backend Python (app.py).
 * Dipakai bila TMDB_READ_ACCESS_TOKEN / TMDB_API_KEY tidak diisi.
 */
const BASIS = () => (process.env.KATALOG_API ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

type BarisFilm = {
  id: number | null;
  tmdb_id: number;
  title: string;
  original_title: string | null;
  year: number | null;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  imdb_score: number | null;
  runtime_min: number | null;
  genres: string;
  provider: string | null;
  provider_name: string | null;
  watch_url: string | null;
  monetization: string | null;
};

export type Orang = { id: number; nama: string; foto: string | null };

const GENRE: [number, string, string[]][] = [
  [28, "Laga", ["Action", "act"]],
  [12, "Petualangan", ["Adventure"]],
  [16, "Animasi", ["Animation", "ani"]],
  [35, "Komedi", ["Comedy", "cmy"]],
  [80, "Kriminal", ["Crime", "crm"]],
  [99, "Dokumenter", ["Documentary", "doc"]],
  [18, "Drama", ["Drama", "drm"]],
  [10751, "Keluarga", ["Family", "fml"]],
  [14, "Fantasi", ["Fantasy", "fnt"]],
  [36, "Sejarah", ["History", "hst"]],
  [27, "Horor", ["Horror", "hrr"]],
  [10402, "Musik", ["Music", "msc"]],
  [9648, "Misteri", ["Mystery"]],
  [10749, "Romansa", ["Romance", "rma"]],
  [878, "Fiksi Ilmiah", ["Science Fiction", "scf"]],
  [10770, "Film TV", ["TV Movie"]],
  [53, "Thriller", ["Thriller", "trl"]],
  [10752, "Perang", ["War", "war"]],
  [37, "Barat", ["Western", "Barat", "west"]],
];
const PETA_GENRE = new Map<string, { id: number; nama: string }>();
for (const [id, nama, alias] of GENRE) for (const a of alias) PETA_GENRE.set(a.toLowerCase(), { id, nama });

function genreDari(raw: string): { id: number; nama: string }[] {
  const unik = new Map<number, string>();
  for (const bagian of (raw || "").split(",")) {
    const g = PETA_GENRE.get(bagian.trim().toLowerCase());
    if (g && !unik.has(g.id)) unik.set(g.id, g.nama);
  }
  return [...unik.entries()].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.id - b.id);
}

/** Ubah URL gambar TMDB penuh menjadi path relatif yang dipakai next/image. */
function pathGambar(url: string | null): string | null {
  if (!url) return null;
  const cocok = /image\.tmdb\.org\/t\/p\/[^/]+(\/.+)$/.exec(url);
  return cocok ? cocok[1] : null;
}

function slugLayanan(nama: string) {
  return nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function logoLayanan(nama: string): string | null {
  const berkas = slugLayanan(nama) + ".png";
  return existsSync(path.join(process.cwd(), "public", "layanan", berkas)) ? `/layanan/${berkas}` : null;
}

type LayananLokal = { id: number; kode: string; nama: string };

function petaLayanan(baris: BarisFilm[]): LayananLokal[] {
  const unik = new Map<string, string>();
  for (const b of baris) {
    const kode = b.provider || b.provider_name || "lain";
    if (b.provider_name) unik.set(kode, b.provider_name);
  }
  return [...unik.entries()]
    .sort((a, b) => a[1].localeCompare(b[1], "id"))
    .map(([kode, nama], i) => ({ id: i + 1, kode, nama }));
}

let memo: { waktu: number; data: BarisFilm[] } | null = null;
const UMUR_MEMO = 20_000;

/**
 * Urutan "populer" versi lokal. film.db memuat banyak entri 2026+ berating 10.0
 * yang belum punya sumber stream, jadi film yang sudah tayang, berdurasi panjang,
 * dan berating wajar (bukan short/trailer) diutamakan lebih dulu.
 */
function peringkat(b: BarisFilm): number {
  const rating = Number(b.imdb_score) || 0;
  const tahun = b.year || 0;
  const durasi = Number(b.runtime_min) || 0;
  const layak = tahun >= 1950 && tahun <= 2025 && durasi >= 60 && rating >= 7 && rating <= 9.3 && !!b.backdrop;
  // Judul beraksara Latin diutamakan untuk beranda (lebih dikenal penonton Indonesia);
  // judul beraksara lain tetap bisa dicari dan dijelajahi.
  const latin = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u.test(b.title);
  if (layak && latin) return 0;
  if (layak) return 1;
  if (tahun <= 2025 && durasi >= 60 && rating > 0) return 2;
  if (tahun <= 2025) return 3;
  return 4;
}

function lebihUtama(a: BarisFilm, b: BarisFilm): number {
  const lengkap = (x: BarisFilm) => (x.backdrop ? 1 : 0) + (x.overview ? 1 : 0) + (x.poster ? 1 : 0);
  const layanan = (x: BarisFilm) => (x.provider_name && x.provider_name.toLowerCase() !== "tmdb" ? 1 : 0);
  return layanan(a) - layanan(b) || lengkap(a) - lengkap(b) || (Number(a.imdb_score) || 0) - (Number(b.imdb_score) || 0);
}

async function ambilSemua(): Promise<BarisFilm[]> {
  if (memo && Date.now() - memo.waktu < UMUR_MEMO) return memo.data;
  let res: Response;
  try {
    res = await fetch(`${BASIS()}/api/films?limit=5000&offset=0`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    throw new GalatTmdb("gagal", "Backend katalog lokal (app.py) tidak dapat dihubungi.");
  }
  if (!res.ok) throw new GalatTmdb("gagal", `Backend katalog menjawab ${res.status}.`);
  const data = (await res.json()) as BarisFilm[];
  // Satu film bisa punya beberapa baris (beda layanan) di film.db: gabungkan per tmdb_id.
  const unik = new Map<number, BarisFilm>();
  for (const f of data) {
    if (!Number.isInteger(f.tmdb_id) || f.tmdb_id <= 0 || !f.title) continue;
    const ada = unik.get(f.tmdb_id);
    if (!ada || lebihUtama(f, ada) > 0) unik.set(f.tmdb_id, f);
  }
  const bersih = [...unik.values()].sort(
    (a, b) =>
      peringkat(a) - peringkat(b) ||
      (Number(b.imdb_score) || 0) - (Number(a.imdb_score) || 0) ||
      (b.year || 0) - (a.year || 0) ||
      a.title.localeCompare(b.title, "id"),
  );
  memo = { waktu: Date.now(), data: bersih };
  return bersih;
}

function keJudulLokal(b: BarisFilm): Judul {
  const rating = Number(b.imdb_score) || 0;
  return {
    id: b.tmdb_id,
    jenis: "film",
    judul: b.title,
    judulAsli: b.original_title || b.title,
    sinopsis: b.overview || "",
    backdrop: pathGambar(b.backdrop) ?? pathGambar(b.poster),
    poster: pathGambar(b.poster),
    tanggalRilis: b.year ? `${b.year}-01-01` : null,
    rating,
    jumlahSuara: rating > 0 ? 1 : 0,
    popularitas: rating,
    genreIds: genreDari(b.genres).map((g) => g.id),
  };
}

function keDetailLokal(b: BarisFilm, semua: BarisFilm[], peta: LayananLokal[]): Detail {
  const dasar = keJudulLokal(b);
  const genre = genreDari(b.genres);
  const ids = new Set(genre.map((g) => g.id));
  const serupa = semua
    .filter((x) => x.tmdb_id !== b.tmdb_id)
    .map((x) => ({
      b: x,
      sama: genreDari(x.genres).filter((g) => ids.has(g.id)).length,
      rating: Number(x.imdb_score) || 0,
    }))
    .filter((x) => x.sama > 0 && x.b.backdrop)
    .sort((a, c) => c.sama - a.sama || c.rating - a.rating)
    .slice(0, 12)
    .map((x) => keJudulLokal(x.b));

  const namaLayanan = b.provider_name || b.provider || "Lainnya";
  const ketemu = peta.find((l) => l.nama === namaLayanan || l.kode === b.provider);
  const layanan: Layanan = { id: ketemu?.id ?? 9999, nama: namaLayanan, logo: logoLayanan(namaLayanan) };
  const ketersediaan: Ketersediaan = { gratis: [], langganan: [], sewa: [], beli: [], tautan: b.watch_url ?? null };
  const skema = (b.monetization || "").toUpperCase();
  if (b.provider !== "tmdb") {
    if (skema === "FLATRATE" || skema === "STREAM") ketersediaan.langganan.push(layanan);
    else if (skema === "RENT") ketersediaan.sewa.push(layanan);
    else if (skema === "BUY") ketersediaan.beli.push(layanan);
    else if (skema === "FREE" || skema === "ADS") ketersediaan.gratis.push(layanan);
  }

  return {
    ...dasar,
    durasi: b.runtime_min || null,
    genre,
    genreIds: genre.map((g) => g.id),
    logo: null,
    usia: null,
    trailerYoutube: null,
    pemeran: [],
    serupa,
    ketersediaan,
    musim: [],
  };
}

export async function ambilHero(): Promise<Detail[]> {
  const semua = await ambilSemua();
  const peta = petaLayanan(semua);
  const pilihan = semua
    .filter((b) => b.backdrop && b.overview && (Number(b.imdb_score) || 0) > 0)
    .slice(0, 5)
    .map((b) => keDetailLokal(b, semua, peta));
  return Promise.all(
    pilihan.map(async (d) => {
      const m = await tmdbDetail<MentahDetail>(`/movie/${d.id}`, { language: "id-ID" });
      return { ...d, sinopsis: m?.overview || d.sinopsis };
    }),
  );
}

export async function ambilTop10(): Promise<PerJenis> {
  const semua = await ambilSemua();
  const film = semua
    .filter((b) => b.backdrop && (Number(b.imdb_score) || 0) > 0)
    .slice(0, 10)
    .map(keJudulLokal);
  return { semua: film, film, serial: [] };
}

export async function ambilTrending(jenis: Jenis): Promise<Judul[]> {
  if (jenis === "serial") return [];
  const semua = await ambilSemua();
  return semua
    .filter((b) => b.backdrop)
    .slice(0, 24)
    .map(keJudulLokal);
}

export async function ambilLayanan(): Promise<Layanan[]> {
  const semua = await ambilSemua();
  return petaLayanan(semua).map((l) => ({ id: l.id, nama: l.nama, logo: logoLayanan(l.nama) }));
}

export async function ambilGenre(jenis: Jenis): Promise<{ id: number; nama: string }[]> {
  if (jenis === "serial") return [];
  const semua = await ambilSemua();
  const ada = new Set<number>();
  for (const b of semua) for (const g of genreDari(b.genres)) ada.add(g.id);
  return GENRE.filter(([id]) => ada.has(id)).map(([id, nama]) => ({ id, nama }));
}

export async function ambilJelajah(jenis: Jenis, params?: Opsi["params"]) {
  if (jenis === "serial") return { hasil: [] as Judul[], totalHalaman: 1 };
  const semua = await ambilSemua();
  const p = params ?? {};
  const genre = p.with_genres ? Number(p.with_genres) : null;
  const tahun = p.primary_release_year ? Number(p.primary_release_year) : null;
  const layananId = p.with_watch_providers ? Number(p.with_watch_providers) : null;
  const negara = p.with_origin_country ? String(p.with_origin_country) : null;
  const urut = String(p.sort_by ?? "popularity.desc");
  const halaman = Math.max(1, Number(p.page) || 1);

  // film.db belum menyimpan negara asal / bahasa; filter negara tidak bisa diterapkan.
  if (negara) return { hasil: [] as Judul[], totalHalaman: 1 };

  let layananNama: string | null = null;
  if (layananId) {
    const layanan = petaLayanan(semua).find((l) => l.id === layananId);
    if (!layanan) return { hasil: [] as Judul[], totalHalaman: 1 };
    layananNama = layanan.nama;
  }

  let hasil = semua.filter((b) => {
    if (!b.backdrop) return false;
    if (genre && !genreDari(b.genres).some((g) => g.id === genre)) return false;
    if (tahun && b.year !== tahun) return false;
    if (layananNama && (b.provider_name || b.provider) !== layananNama) return false;
    return true;
  });

  const rating = (b: BarisFilm) => Number(b.imdb_score) || 0;
  if (urut.startsWith("vote_average") || urut.startsWith("vote_count")) {
    hasil = [...hasil].sort((a, b) => rating(b) - rating(a) || (b.year || 0) - (a.year || 0));
  } else if (urut.includes(".desc") && (urut.startsWith("primary_release_date") || urut.startsWith("first_air_date"))) {
    hasil = [...hasil].sort((a, b) => (b.year || 0) - (a.year || 0) || rating(b) - rating(a));
  }
  // "popularity.desc": pertahankan urutan katalog (skor IMDb lalu tahun terbaru).

  const perHalaman = 20;
  const totalHalaman = Math.max(1, Math.ceil(hasil.length / perHalaman));
  const mulai = (Math.min(halaman, totalHalaman) - 1) * perHalaman;
  return {
    hasil: hasil.slice(mulai, mulai + perHalaman).map(keJudulLokal),
    totalHalaman,
  };
}

export async function cari(q: string): Promise<{ film: Judul[]; serial: Judul[]; pemeran: Orang[] }> {
  const kata = q.trim().toLowerCase();
  if (!kata) return { film: [], serial: [], pemeran: [] };
  const semua = await ambilSemua();
  const film = semua
    .filter((b) => `${b.title} ${b.original_title ?? ""}`.toLowerCase().includes(kata))
    .slice(0, 6)
    .map(keJudulLokal);
  return { film, serial: [], pemeran: [] };
}

export async function ambilPemeran(id: number): Promise<Orang & { karya: Judul[] }> {
  const p = Number.isInteger(id) && id > 0
    ? await tmdbDetail<{ id: number; name: string; profile_path: string | null; combined_credits?: { cast?: MentahJudul[] } }>(
        `/person/${id}`,
        { language: "id-ID", append_to_response: "combined_credits" },
      )
    : null;
  if (!p) throw new GalatTmdb("tidak-ditemukan", `Pemeran ${id} belum ada di katalog lokal.`);
  // Hanya karya yang ada di katalog lokal, supaya tautannya tidak buntu.
  const diperankan = new Set((p.combined_credits?.cast ?? []).filter((k) => k.media_type === "movie").map((k) => k.id));
  const karya = (await ambilSemua()).filter((b) => b.backdrop && diperankan.has(b.tmdb_id as number)).map(keJudulLokal);
  return { id: p.id, nama: p.name, foto: p.profile_path, karya: karya.slice(0, 40) };
}

// film.db tidak menyimpan pemeran dan trailer. Keduanya diambil dari TMDB bila
// TMDB_DETAIL_KEY diisi; katalog tetap dari sumber lokal.
async function tmdbDetail<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const kunci = process.env.TMDB_DETAIL_KEY?.trim();
  if (!kunci) return null;
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const token = kunci.startsWith("eyJ"); // Read Access Token, bukan API Key
  if (!token) url.searchParams.set("api_key", kunci);
  try {
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${kunci}` } : undefined,
      next: { revalidate: 60 * 60 * 24 },
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null; // Gagal mengambil tambahan tidak boleh menggagalkan halaman detail.
  }
}

export async function ambilDetail(jenis: Jenis, id: number): Promise<Detail> {
  if (!Number.isInteger(id) || id <= 0) throw new GalatTmdb("tidak-ditemukan", "ID judul tidak sah.");
  if (jenis === "serial") throw new GalatTmdb("tidak-ditemukan", "Serial belum ada di katalog lokal.");
  const semua = await ambilSemua();
  const b = semua.find((x) => x.tmdb_id === id);
  if (!b) throw new GalatTmdb("tidak-ditemukan", `Judul ${id} tidak ada di katalog lokal.`);
  const detail = keDetailLokal(b, semua, petaLayanan(semua));
  const m = await tmdbDetail<MentahDetail>(`/movie/${id}`, {
    language: "id-ID",
    append_to_response: "videos,credits",
    include_video_language: "id,en,null",
  });
  if (!m) return detail;
  const { pemeran, trailerYoutube } = keDetail(m, "film");
  // Sinopsis Indonesia diutamakan; bila TMDB belum punya, pakai yang dari film.db.
  return { ...detail, sinopsis: m.overview || detail.sinopsis, pemeran, trailerYoutube };
}

export async function ambilEpisode(_idSerial: number, _nomorMusim: number): Promise<Episode[]> {
  return [];
}

export async function ambilFilmIndonesia(): Promise<Judul[]> {
  return [];
}

export async function ambilAnime(): Promise<Judul[]> {
  const semua = await ambilSemua();
  return semua
    .filter((b) => b.backdrop && genreDari(b.genres).some((g) => g.id === 16))
    .slice(0, 20)
    .map(keJudulLokal);
}

export async function ambilKDrama(): Promise<Judul[]> {
  return [];
}

export async function ambilKMovie(): Promise<Judul[]> {
  return [];
}

export async function ambilJDrama(): Promise<Judul[]> {
  return [];
}

export async function ambilCDrama(): Promise<Judul[]> {
  return [];
}

export async function ambilPinoyMovie(): Promise<Judul[]> {
  return [];
}

/** Rak "Bisa ditonton di sini": film teratas yang stream-nya disiapkan oleh backend lokal. */
export async function ambilUntukDitonton(batas = 12): Promise<Judul[]> {
  const semua = await ambilSemua();
  return semua
    .filter((b) => b.backdrop)
    .slice(0, batas)
    .map(keJudulLokal);
}
