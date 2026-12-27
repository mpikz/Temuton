import { videoTayang, wilayahIzin } from "@/lib/izin";
import { cekToken, rahasiaMedia } from "@/lib/media/tanda";
import { wilayahDiizinkan } from "@/lib/media/wilayah";
import { penyimpanan } from "@/lib/video/penyimpanan";

type Konteks = { params: Promise<{ token: string; videoId: string; berkas: string[] }> };

const tolak = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/** Setiap permintaan diperiksa ulang, sehingga penurunan video berlaku seketika. */
export async function GET(request: Request, { params }: Konteks) {
  const { token, videoId, berkas } = await params;
  const rahasia = rahasiaMedia();
  if (!rahasia || !cekToken(token, videoId, rahasia)) return tolak(403);
  if (!(await videoTayang(videoId))) return tolak(403);
  if (!wilayahDiizinkan(request.headers, await wilayahIzin(videoId))) return tolak(451);

  const hasil = await penyimpanan().buka(videoId, berkas.join("/"));
  if (!hasil) return tolak(404);
  return new Response(hasil.isi, {
    headers: {
      "Content-Type": hasil.tipe,
      "Content-Length": String(hasil.ukuran),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
