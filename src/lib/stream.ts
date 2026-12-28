import "server-only";

/** Basis backend Python (app.py) yang menyediakan katalog + stream HLS. */
export const BASIS_API = () => (process.env.KATALOG_API ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export type VariasiStream = {
  resolution: string | null;
  bandwidth: number;
  codecs: string | null;
  frame_rate: string | null;
  segments_count: number;
  src: string;
};

export type SesiStream = {
  sid: string;
  tmdb_id: number | null;
  type: string | null;
  title: string | null;
  imdb_id: string | null;
  file_name: string | null;
  master: string;
  streams: { index: number; variants: VariasiStream[] }[];
};

/** Minta backend menyiapkan sesi pemutaran (resolve stream + proxy HLS lokal). */
export async function buatSesiStream(
  id: number,
  jenis: "film" | "serial",
  musim?: number,
  episode?: number,
): Promise<SesiStream> {
  const q = new URLSearchParams({ type: jenis === "serial" ? "tv" : "movie" });
  if (jenis === "serial") {
    q.set("season", String(musim ?? 1));
    q.set("episode", String(episode ?? 1));
  }
  let res: Response;
  try {
    res = await fetch(`${BASIS_API()}/api/stream/${id}?${q}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
  } catch {
    throw new Error("Backend stream (app.py di port 8000) tidak dapat dihubungi.");
  }
  const data = (await res.json().catch(() => null)) as Partial<SesiStream> & { error?: string } | null;
  if (!res.ok || !data?.sid) throw new Error(data?.error || `Stream gagal disiapkan (HTTP ${res.status}).`);
  return {
    ...(data as SesiStream),
    master: data.master || `/hls/${data.sid}/master.m3u8`,
  };
}
