import { ambilJelajah } from "@/lib/tmdb/queries";

/** Film populer satu genre, untuk tombol genre di halaman Cari. */
export async function GET(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return Response.json({ galat: "genre tidak sah" }, { status: 400 });
  try {
    const { hasil } = await ambilJelajah("film", { with_genres: id, sort_by: "popularity.desc" });
    return Response.json(hasil);
  } catch {
    return Response.json({ galat: "gagal" }, { status: 502 });
  }
}
