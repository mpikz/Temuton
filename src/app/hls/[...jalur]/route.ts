import { BASIS_API } from "@/lib/stream";

export const dynamic = "force-dynamic";

/**
 * Proxy HLS same-origin: /hls/<sid>/master.m3u8, /hls/<sid>/<si>/<vi>/index.m3u8,
 * dan /hls/<sid>/<si>/<vi>/seg/<n>.ts diteruskan ke backend Python (app.py).
 */
async function teruskan(request: Request, konteks: { params: Promise<{ jalur: string[] }> }) {
  const { jalur } = await konteks.params;
  if (!jalur?.length) return new Response("Tidak ditemukan.", { status: 404 });
  const tujuan = `${BASIS_API()}/hls/${jalur.map(encodeURIComponent).join("/")}`;
  let hulu: Response;
  try {
    hulu = await fetch(tujuan, {
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    return new Response("Backend stream tidak dapat dihubungi.", { status: 502 });
  }
  const headers = new Headers();
  const tipe = hulu.headers.get("content-type");
  if (tipe) headers.set("Content-Type", tipe);
  headers.set(
    "Cache-Control",
    hulu.ok && jalur[jalur.length - 1] !== "master.m3u8" ? "private, max-age=3600" : "no-store",
  );
  return new Response(request.method === "HEAD" ? null : hulu.body, { status: hulu.status, headers });
}

export const GET = teruskan;
export const HEAD = teruskan;
