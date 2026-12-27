import "server-only";
import { redirect } from "next/navigation";
import { adaSupabase, db } from "@/lib/supabase/layanan";
import { klienSesi } from "@/lib/supabase/sesi";

export type Admin = { id: string; email: string };

export async function adminSaatIni(): Promise<Admin | null> {
  if (!adaSupabase()) return null;
  const supabase = await klienSesi();
  // getUser() memverifikasi token ke Supabase, tidak sekadar membaca cookie.
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: baris } = await db().from("admin").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return baris ? { id: data.user.id, email: data.user.email ?? "" } : null;
}

export async function wajibAdmin() {
  return (await adminSaatIni()) ?? redirect("/admin/masuk");
}

export async function catat(admin: Admin, aksi: string, videoId: string | null, rincian: object = {}) {
  const { error } = await db()
    .from("catatan_admin")
    .insert({ admin_id: admin.id, email: admin.email, aksi, video_id: videoId, rincian });
  if (error) throw new Error("Tindakan tidak bisa dicatat.");
}
