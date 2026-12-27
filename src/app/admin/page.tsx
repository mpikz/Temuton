import Link from "next/link";
import { Formulir, Isian } from "@/components/admin/Formulir";
import { wajibAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/layanan";
import { buatVideo, keluar } from "./actions";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const admin = await wajibAdmin();
  // Selaraskan status video yang izinnya sudah berakhir.
  await db().rpc("turunkan_kedaluwarsa");
  const { data, error } = await db().from("video").select("id, judul, jenis, musim, episode, status").order("dibuat", { ascending: false });

  return (
    <>
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="mr-auto text-rak">Admin</h1>
        <span className="text-sm text-teks-2">{admin.email}</span>
        <Link href="/admin/catatan" className="text-aksi underline">Catatan tindakan</Link>
        <form action={keluar}>
          <button className="cursor-pointer text-aksi underline">Keluar</button>
        </form>
      </header>

      <section className="space-y-3 rounded-kartu bg-tint p-4">
        <h2 className="text-aksi">Video baru</h2>
        <Formulir aksi={buatVideo} tombol="Buat" className="grid gap-3 md:grid-cols-4 md:items-end">
          <label className="flex flex-col gap-1 text-sm text-teks-2">
            Jenis
            <select name="jenis" className="min-h-11 rounded-kartu bg-tombol px-3 text-teks [&>option]:bg-tint">
              <option value="film">Film</option>
              <option value="serial">Serial (per episode)</option>
            </select>
          </label>
          <Isian label="ID TMDB" name="tmdbId" type="number" min={1} required />
          <Isian label="Musim (serial)" name="musim" type="number" min={1} />
          <Isian label="Episode (serial)" name="episode" type="number" min={1} />
        </Formulir>
      </section>

      <section className="space-y-2">
        <h2 className="text-aksi">Video</h2>
        {error ? (
          <p role="alert" className="text-teks-2">Daftar gagal dimuat.</p>
        ) : !data.length ? (
          <p className="text-teks-2">Belum ada video.</p>
        ) : (
          <ul className="space-y-2">
            {data.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/video/${v.id}`} className="flex justify-between gap-3 rounded-kartu bg-tint p-3 hover:bg-aktif">
                  <span className="truncate">
                    {v.judul}
                    {v.musim && ` · M${v.musim} E${v.episode}`}
                  </span>
                  <span className="text-aksen capitalize">{v.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
