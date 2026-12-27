import { after } from "next/server";
import { adminSaatIni, catat } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/layanan";
import { UUID } from "@/lib/video/jalur";
import { penyimpanan } from "@/lib/video/penyimpanan";

const MAKS = 10 * 1024 ** 3; // 10 GB
const galat = (pesan: string, status: number) => Response.json({ galat: pesan }, { status });

/** Video diunggah sebagai badan permintaan mentah agar bisa dialirkan langsung ke disk. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Tolak permintaan lintas situs.
  const asal = request.headers.get("origin");
  if (!asal || new URL(asal).host !== request.headers.get("host")) return galat("Asal permintaan ditolak.", 403);
  const admin = await adminSaatIni();
  if (!admin) return galat("Silakan masuk sebagai admin.", 401);
  const { id } = await params;
  if (!UUID.test(id) || !request.body) return galat("Permintaan tidak sah.", 400);
  const { data: video } = await db().from("video").select("id, status").eq("id", id).maybeSingle();
  if (!video) return galat("Video tidak ditemukan.", 404);
  if (video.status === "diproses") return galat("Video ini sedang diproses.", 409);

  try {
    await penyimpanan().simpanSumber(id, request.body, MAKS);
  } catch {
    return galat("Unggahan gagal.", 500);
  }
  // Selama diproses video tidak tayang, termasuk bila sebelumnya sudah terbit.
  const ubah = await db().from("video").update({ status: "diproses", siap_putar: false, kesalahan: null }).eq("id", id);
  if (ubah.error) return galat("Status gagal diubah.", 500);
  await catat(admin, "unggah-video", id);

  after(async () => {
    try {
      await penyimpanan().proses(id);
      await db().from("video").update({ status: "siap", siap_putar: true }).eq("id", id);
    } catch (e) {
      const kesalahan = e instanceof Error ? e.message.slice(0, 300) : "Gagal diproses.";
      await db().from("video").update({ status: "draf", kesalahan }).eq("id", id);
    }
  });
  return Response.json({ status: "diproses" }, { status: 202 });
}
