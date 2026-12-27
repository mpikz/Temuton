import "server-only";

const BASIS = "https://api.themoviedb.org/3";

export type JenisGalat = "belum-dikonfigurasi" | "tidak-ditemukan" | "gagal";

export class GalatTmdb extends Error {
  constructor(
    readonly jenis: JenisGalat,
    pesan: string,
  ) {
    super(pesan);
    this.name = "GalatTmdb";
  }
}

export type Opsi = {
  params?: Record<string, string | number | boolean | undefined>;
  bahasa?: "id-ID" | "en-US";
  /** Umur cache dalam detik. */
  revalidate?: number;
};

export async function tmdb<T>(path: string, { params, bahasa = "id-ID", revalidate = 3600 }: Opsi = {}): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!token && !apiKey) {
    throw new GalatTmdb("belum-dikonfigurasi", "TMDB_READ_ACCESS_TOKEN atau TMDB_API_KEY belum diisi.");
  }

  const url = new URL(BASIS + path);
  const semua = { language: bahasa, region: "ID", watch_region: "ID", include_adult: false, ...params };
  for (const [k, v] of Object.entries(semua)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }
  if (!token) url.searchParams.set("api_key", apiKey!);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Pesan asli tidak diteruskan karena bisa memuat URL beserta api_key.
    throw new GalatTmdb("gagal", `TMDB tidak dapat dihubungi (${path}).`);
  }

  if (res.status === 404) throw new GalatTmdb("tidak-ditemukan", `Data tidak ditemukan (${path}).`);
  if (!res.ok) throw new GalatTmdb("gagal", `TMDB menjawab ${res.status} (${path}).`);
  return res.json() as Promise<T>;
}
