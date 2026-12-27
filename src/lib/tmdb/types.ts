export type Jenis = "film" | "serial";

export type Judul = {
  id: number;
  jenis: Jenis;
  judul: string;
  judulAsli: string;
  sinopsis: string;
  backdrop: string | null;
  poster: string | null;
  tanggalRilis: string | null;
  rating: number;
  jumlahSuara: number;
  popularitas: number;
  genreIds: number[];
};

/** `poster` bisa kosong pada My List yang disimpan sebelum kartu memakai poster. */
export type JudulKartu = Pick<Judul, "id" | "jenis" | "judul" | "backdrop" | "tanggalRilis" | "rating" | "jumlahSuara"> & { poster?: string | null };

export type PerJenis = { semua: Judul[]; film: Judul[]; serial: Judul[] };

export type Layanan = { id: number; nama: string; logo: string | null };

export type Ketersediaan = {
  /** Gratis, termasuk yang disertai iklan. */
  gratis: Layanan[];
  langganan: Layanan[];
  sewa: Layanan[];
  beli: Layanan[];
  /** Halaman TMDB (data JustWatch) untuk judul ini; TMDB tidak memberi tautan per layanan. */
  tautan: string | null;
};

export type Pemeran = { id: number; nama: string; peran: string; foto: string | null };

export type Musim = { nomor: number; nama: string; jumlahEpisode: number };

export type Episode = {
  nomor: number;
  nama: string;
  sinopsis: string;
  gambar: string | null;
  tanggalTayang: string | null;
  durasi: number | null;
};

export type Detail = Judul & {
  durasi: number | null;
  genre: { id: number; nama: string }[];
  logo: string | null;
  usia: string | null;
  trailerYoutube: string | null;
  pemeran: Pemeran[];
  serupa: Judul[];
  ketersediaan: Ketersediaan;
  musim: Musim[];
};

// ----- Bentuk mentah dari TMDB (hanya bidang yang dipakai) -----

export type MentahJudul = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  original_language?: string;
  overview?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
};

export type Halaman<T> = { page: number; results: T[]; total_pages: number; total_results: number };

export type MentahLayanan = {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
  display_priorities?: Record<string, number>;
};

export type MentahKetersediaan = {
  link?: string;
  free?: MentahLayanan[];
  ads?: MentahLayanan[];
  flatrate?: MentahLayanan[];
  rent?: MentahLayanan[];
  buy?: MentahLayanan[];
};

export type MentahVideo = { key: string; site: string; type: string; official?: boolean; iso_639_1?: string };

export type MentahDetail = MentahJudul & {
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  seasons?: { season_number: number; name: string; episode_count: number }[];
  videos?: { results: MentahVideo[] };
  images?: { logos?: { file_path: string; iso_639_1: string | null }[] };
  credits?: { cast?: { id: number; name: string; character?: string; profile_path: string | null }[] };
  aggregate_credits?: {
    cast?: { id: number; name: string; roles?: { character: string }[]; profile_path: string | null }[];
  };
  similar?: Halaman<MentahJudul>;
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string; release_date: string; type: number }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  "watch/providers"?: { results?: Record<string, MentahKetersediaan> };
};
