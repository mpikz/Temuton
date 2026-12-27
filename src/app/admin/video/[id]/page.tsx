import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulir, Isian } from "@/components/admin/Formulir";
import { UnggahVideo } from "@/components/admin/UnggahVideo";
import { wajibAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/layanan";
import { formatTanggal, hariIni } from "@/lib/tanggal";
import { UUID } from "@/lib/video/jalur";
import { cabutIzin, lihatBukti, tambahIzin, ubahStatus, unggahSubtitle } from "../../actions";

export const dynamic = "force-dynamic";

export default async function VideoAdmin({ params }: { params: Promise<{ id: string }> }) {
  await wajibAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  await db().rpc("turunkan_kedaluwarsa");
  const [video, izin, subtitle] = await Promise.all([
    db().from("video").select("*").eq("id", id).maybeSingle(),
    db().from("izin").select("*").eq("video_id", id).order("dibuat", { ascending: false }),
    db().from("subtitle").select("bahasa, label").eq("video_id", id).order("bahasa"),
  ]);
  if (video.error || izin.error || subtitle.error) return <p role="alert">Data gagal dimuat.</p>;
  if (!video.data) notFound();
  const v = video.data;

  const hari = hariIni();
  const keadaan = (i: (typeof izin.data)[number]) =>
    i.dicabut ? "Dicabut" : hari < i.mulai ? "Belum berlaku" : hari > i.berakhir ? "Berakhir" : "Berlaku";
  const aktif = izin.data.some((i) => keadaan(i) === "Berlaku" && i.bukti_path && i.wilayah.some((w: string) => w === "ID" || w === "DUNIA"));
  const kurang = [!v.siap_putar && "video belum siap", !aktif && "belum ada izin aktif berbukti untuk Indonesia"].filter(Boolean);
  const tersembunyi = <input type="hidden" name="videoId" value={id} />;
  const kotak = "space-y-3 rounded-kartu bg-tint p-4";

  return (
    <>
      <Link href="/admin" className="text-aksi text-teks-2 hover:text-teks">← Semua video</Link>
      <header>
        <h1 className="text-rak">
          {v.judul}
          {v.musim && ` · Musim ${v.musim}, Episode ${v.episode}`}
        </h1>
        <p>
          Status: <span className="text-aksen capitalize">{v.status}</span>
        </p>
        {v.kesalahan && <p role="alert" className="text-usia">Pemrosesan gagal: {v.kesalahan}</p>}
      </header>

      <section className={kotak}>
        <h2 className="text-aksi">Terbitkan</h2>
        {v.status === "terbit" ? (
          <Formulir aksi={ubahStatus} tombol="Turunkan">
            {tersembunyi}
            <input type="hidden" name="status" value="diturunkan" />
            <Link href={`/tonton/${id}`} className="block underline">Buka pemutar</Link>
          </Formulir>
        ) : (
          <Formulir aksi={ubahStatus} tombol="Terbitkan" nonaktif={kurang.length > 0}>
            {tersembunyi}
            <input type="hidden" name="status" value="terbit" />
            {kurang.length > 0 && <p className="text-sm text-teks-2">Terkunci: {kurang.join(" dan ")}.</p>}
          </Formulir>
        )}
      </section>

      <section className={kotak}>
        <h2 className="text-aksi">Video</h2>
        <UnggahVideo videoId={id} diproses={v.status === "diproses"} />
        <p className="text-sm text-teks-2">Mengunggah ulang menurunkan video sampai selesai diproses dan diterbitkan lagi.</p>
      </section>

      <section className={kotak}>
        <h2 className="text-aksi">Izin</h2>
        {!izin.data.length && <p className="text-teks-2">Belum ada izin.</p>}
        <ul className="space-y-2">
          {izin.data.map((i) => (
            <li key={i.id} className="space-y-2 rounded-kartu bg-tombol p-3 text-sm">
              <p>
                <strong>{i.pemegang_hak}</strong> · {i.nomor_dokumen} · <span className="text-aksen">{keadaan(i)}</span>
              </p>
              <p className="text-teks-2">
                {formatTanggal(i.mulai)} – {formatTanggal(i.berakhir)} · Wilayah {i.wilayah.join(", ")}
              </p>
              <div className="flex flex-wrap items-start gap-3">
                <form action={lihatBukti}>
                  <input type="hidden" name="izinId" value={i.id} />
                  <button className="min-h-11 cursor-pointer underline">Lihat bukti</button>
                </form>
                {!i.dicabut && (
                  <Formulir aksi={cabutIzin} tombol="Cabut izin">
                    {tersembunyi}
                    <input type="hidden" name="izinId" value={i.id} />
                  </Formulir>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Formulir aksi={tambahIzin} tombol="Simpan izin" className="grid gap-3 md:grid-cols-2 md:items-end">
          {tersembunyi}
          <Isian label="Pemegang hak" name="pemegang" required />
          <Isian label="Nomor atau nama dokumen" name="nomor" required />
          <Isian label="Wilayah (kode negara atau DUNIA)" name="wilayah" defaultValue="ID" required />
          <Isian label="Bukti izin (PDF/PNG/JPG, maks. 8 MB)" name="bukti" type="file" accept=".pdf,.png,.jpg,.jpeg" required />
          <Isian label="Tanggal mulai" name="mulai" type="date" required />
          <Isian label="Tanggal berakhir" name="berakhir" type="date" required />
        </Formulir>
      </section>

      <section className={kotak}>
        <h2 className="text-aksi">Subtitle</h2>
        <p className="text-sm text-teks-2">{subtitle.data.length ? subtitle.data.map((s) => `${s.label} (${s.bahasa})`).join(", ") : "Belum ada subtitle."}</p>
        <Formulir aksi={unggahSubtitle} tombol="Unggah subtitle" className="grid gap-3 md:grid-cols-3 md:items-end">
          {tersembunyi}
          <Isian label="Kode bahasa" name="bahasa" defaultValue="id" required />
          <Isian label="Label" name="label" defaultValue="Indonesia" required />
          <Isian label="Berkas .vtt" name="berkas" type="file" accept=".vtt" required />
        </Formulir>
      </section>
    </>
  );
}
