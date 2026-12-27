import Link from "next/link";
import { wajibAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/layanan";

export const dynamic = "force-dynamic";

export default async function Catatan() {
  await wajibAdmin();
  const { data, error } = await db().from("catatan_admin").select("*").order("id", { ascending: false }).limit(200);
  const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Jakarta" });

  return (
    <>
      <Link href="/admin" className="text-aksi text-teks-2 hover:text-teks">← Admin</Link>
      <h1 className="text-rak">Catatan tindakan</h1>
      {error ? (
        <p role="alert">Catatan gagal dimuat.</p>
      ) : !data.length ? (
        <p className="text-teks-2">Belum ada catatan.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {data.map((c) => (
            <li key={c.id} className="rounded-kartu bg-tint p-3">
              <p>
                <span className="text-aksen">{c.aksi}</span> · {c.email ?? "sistem"} · {waktu.format(new Date(c.waktu))} WIB
              </p>
              {c.video_id && (
                <Link href={`/admin/video/${c.video_id}`} className="text-teks-2 underline">
                  Video terkait
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
