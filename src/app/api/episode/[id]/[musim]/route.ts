import { ambilEpisode } from "@/lib/tmdb/queries";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; musim: string }> }) {
  const { id, musim } = await params;
  // Hanya angka, agar tidak bisa dipakai meminta jalur TMDB lain.
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,4}$/.test(musim)) return Response.json({ galat: "tidak sah" }, { status: 400 });
  try {
    return Response.json(await ambilEpisode(Number(id), Number(musim)));
  } catch {
    return Response.json({ galat: "gagal" }, { status: 502 });
  }
}
