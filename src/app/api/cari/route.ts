import { cari } from "@/lib/tmdb/queries";

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return Response.json({ film: [], serial: [], pemeran: [] });
  try {
    return Response.json(await cari(q));
  } catch {
    return Response.json({ galat: "gagal" }, { status: 502 });
  }
}
