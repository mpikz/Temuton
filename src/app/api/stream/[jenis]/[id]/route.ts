import { buatSesiStream } from "@/lib/stream";

export const dynamic = "force-dynamic";

/**
 * GET /api/stream/film/<tmdb>              -> sesi pemutaran film
 * GET /api/stream/serial/<tmdb>?musim=1&episode=1 -> sesi pemutaran serial
 *
 * Respons sama dengan backend Python; semua URL di dalamnya (/hls/...) same-origin.
 */
export async function GET(request: Request, konteks: { params: Promise<{ jenis: string; id: string }> }) {
  const { jenis, id } = await konteks.params;
  if (!/^\d{1,9}$/.test(id) || (jenis !== "film" && jenis !== "serial")) {
    return Response.json({ galat: "Permintaan tidak sah." }, { status: 400 });
  }
  const q = new URL(request.url).searchParams;
  const musim = Number(q.get("musim") ?? q.get("season") ?? 0) || undefined;
  const episode = Number(q.get("episode") ?? 0) || undefined;
  if (jenis === "serial" && (!musim || !episode)) {
    return Response.json({ galat: "musim dan episode wajib untuk serial." }, { status: 400 });
  }
  try {
    return Response.json(await buatSesiStream(Number(id), jenis, musim, episode));
  } catch (e) {
    return Response.json({ galat: e instanceof Error ? e.message : "Stream gagal disiapkan." }, { status: 502 });
  }
}
