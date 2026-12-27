import { statusJudul } from "@/lib/status";
import { ambilDetail } from "@/lib/tmdb/queries";

export async function GET(_: Request, { params }: { params: Promise<{ jenis: string; id: string }> }) {
  const { jenis, id } = await params;
  if ((jenis !== "film" && jenis !== "serial") || !/^\d{1,9}$/.test(id)) {
    return Response.json({ galat: "tidak sah" }, { status: 400 });
  }
  try {
    const detail = await ambilDetail(jenis, Number(id));
    const tombol = await statusJudul(detail);
    return Response.json({ tombol: tombol.jenis, tanggalRilis: detail.tanggalRilis });
  } catch {
    return Response.json({ galat: "gagal" }, { status: 502 });
  }
}
