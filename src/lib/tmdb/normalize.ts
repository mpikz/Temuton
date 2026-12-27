// Fungsi murni: mengubah jawaban TMDB menjadi tipe aplikasi.
import type {
  Detail,
  Jenis,
  Judul,
  Ketersediaan,
  Layanan,
  MentahDetail,
  MentahJudul,
  MentahKetersediaan,
  MentahLayanan,
  MentahVideo,
} from "./types";

export function keJudul(m: MentahJudul, jenis: Jenis): Judul {
  return {
    id: m.id,
    jenis,
    judul: m.title ?? m.name ?? "",
    judulAsli: m.original_title ?? m.original_name ?? "",
    sinopsis: m.overview ?? "",
    backdrop: m.backdrop_path ?? null,
    poster: m.poster_path ?? null,
    tanggalRilis: m.release_date || m.first_air_date || null,
    rating: m.vote_average ?? 0,
    jumlahSuara: m.vote_count ?? 0,
    popularitas: m.popularity ?? 0,
    genreIds: m.genre_ids ?? [],
  };
}

/** Perlu cadangan bahasa Inggris: sinopsis kosong, atau judul masih beraksara asli. */
export function perluCadangan(m: MentahJudul): boolean {
  const judul = m.title ?? m.name;
  const asli = m.original_title ?? m.original_name;
  const bahasaAsing = !!m.original_language && !["id", "en"].includes(m.original_language);
  return !m.overview || !judul || (bahasaAsing && judul === asli);
}

export function gabungCadangan<T extends MentahJudul>(utama: T, cadangan: MentahJudul | undefined): T {
  if (!cadangan || !perluCadangan(utama)) return utama;
  const asli = utama.original_title ?? utama.original_name;
  const pakai = (a: string | undefined, b: string | undefined) => (!a || a === asli ? b || a : a);
  return {
    ...utama,
    title: pakai(utama.title, cadangan.title),
    name: pakai(utama.name, cadangan.name),
    overview: utama.overview || cadangan.overview,
  };
}

export function keLayanan(m: MentahLayanan): Layanan {
  return { id: m.provider_id, nama: m.provider_name, logo: m.logo_path };
}

export function keKetersediaan(m: MentahKetersediaan | undefined): Ketersediaan {
  const gratis = [...(m?.free ?? []), ...(m?.ads ?? [])];
  return {
    gratis: [...new Map(gratis.map((l) => [l.provider_id, keLayanan(l)])).values()],
    langganan: (m?.flatrate ?? []).map(keLayanan),
    sewa: (m?.rent ?? []).map(keLayanan),
    beli: (m?.buy ?? []).map(keLayanan),
    tautan: m?.link ?? null,
  };
}

/** Trailer YouTube terbaik: trailer lebih dulu dari teaser, lalu resmi, lalu bahasa. */
export function pilihTrailer(videos: MentahVideo[] = []): string | null {
  const bahasa: Record<string, number> = { id: 2, en: 1 };
  const nilai = (v: MentahVideo) =>
    (v.type === "Trailer" ? 100 : 0) + (v.official ? 10 : 0) + (bahasa[v.iso_639_1 ?? ""] ?? 0);
  const calon = videos.filter((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
  return calon.sort((a, b) => nilai(b) - nilai(a))[0]?.key ?? null;
}

/** Tanggal rilis Indonesia (bioskop diutamakan), selain itu tanggal global. */
export function tanggalRilisIndonesia(m: MentahDetail): string | null {
  const lokal = m.release_dates?.results.find((r) => r.iso_3166_1 === "ID")?.release_dates ?? [];
  const pilihan = lokal.find((r) => r.type === 3) ?? lokal[0];
  return pilihan?.release_date.slice(0, 10) || m.release_date || m.first_air_date || null;
}

function klasifikasiUsia(m: MentahDetail): string | null {
  const film = m.release_dates?.results
    .find((r) => r.iso_3166_1 === "ID")
    ?.release_dates.find((r) => r.certification)?.certification;
  return film || m.content_ratings?.results.find((r) => r.iso_3166_1 === "ID")?.rating || null;
}

export function keDetail(m: MentahDetail, jenis: Jenis): Detail {
  const logo = m.images?.logos ?? [];
  const pemeran =
    jenis === "serial"
      ? (m.aggregate_credits?.cast ?? []).map((p) => ({ ...p, character: p.roles?.[0]?.character }))
      : (m.credits?.cast ?? []);

  return {
    ...keJudul(m, jenis),
    tanggalRilis: tanggalRilisIndonesia(m),
    genre: (m.genres ?? []).map((g) => ({ id: g.id, nama: g.name })),
    genreIds: (m.genres ?? []).map((g) => g.id),
    durasi: m.runtime || m.episode_run_time?.[0] || null,
    logo: (logo.find((l) => l.iso_639_1 === "id") ?? logo.find((l) => l.iso_639_1 === "en"))?.file_path ?? null,
    usia: klasifikasiUsia(m),
    trailerYoutube: pilihTrailer(m.videos?.results),
    pemeran: pemeran.slice(0, 20).map((p) => ({ id: p.id, nama: p.name, peran: p.character ?? "", foto: p.profile_path })),
    serupa: (m.similar?.results ?? []).filter((s) => s.backdrop_path).map((s) => keJudul(s, jenis)),
    ketersediaan: keKetersediaan(m["watch/providers"]?.results?.ID),
    musim: (m.seasons ?? [])
      .filter((s) => s.season_number > 0 && s.episode_count > 0)
      .map((s) => ({ nomor: s.season_number, nama: s.name, jumlahEpisode: s.episode_count })),
  };
}
