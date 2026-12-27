import { redirect } from "next/navigation";
import { Formulir, Isian } from "@/components/admin/Formulir";
import { Pesan } from "@/components/Pesan";
import { adminSaatIni } from "@/lib/admin/auth";
import { adaSupabase } from "@/lib/supabase/layanan";
import { masuk } from "../actions";

export const dynamic = "force-dynamic";

export default async function Masuk() {
  if (!adaSupabase()) return <Pesan judul="Supabase belum dikonfigurasi" isi="Isi tiga variabel Supabase di berkas .env.local." />;
  if (await adminSaatIni()) redirect("/admin");
  return (
    <div className="max-w-sm space-y-4">
      <h1 className="text-rak">Masuk admin</h1>
      <Formulir aksi={masuk} tombol="Masuk">
        <Isian label="Email" name="email" type="email" autoComplete="username" required />
        <Isian label="Kata sandi" name="sandi" type="password" autoComplete="current-password" required />
      </Formulir>
    </div>
  );
}
