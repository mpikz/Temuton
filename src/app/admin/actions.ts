"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { catat, wajibAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/layanan";
import { klienSesi } from "@/lib/supabase/sesi";
import { ambilDetail } from "@/lib/tmdb/queries";
import { UUID } from "@/lib/video/jalur";
import { penyimpanan } from "@/lib/video/penyimpanan";

export type Hasil = { galat?: string; pesan?: string };

const teks = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function idVideo(f: FormData) {
  const id = teks(f, "videoId");
  if (!UUID.test(id)) throw new Error("ID video tidak sah.");
  return id;
}

export async function masuk(_: Hasil, f: FormData): Promise<Hasil> {
  const supabase = await klienSesi();
  const { data, error } = await supabase.auth.signInWithPassword({ email: teks(f, "email"), password: String(f.get("sandi") ?? "") });
  const gagal = { galat: "Email atau kata sandi salah, atau akun ini bukan admin." };
  if (error || !data.user) return gagal;
  const { data: baris } = await db().from("admin").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!baris) {
    await supabase.auth.signOut();
    return gagal;
  }
  await catat({ id: data.user.id, email: data.user.email ?? "" }, "masuk", null);
  redirect("/admin");
}

export async function keluar() {
  const admin = await wajibAdmin();
  await catat(admin, "keluar", null);
  await (await klienSesi()).auth.signOut();
  redirect("/admin/masuk");
}

export async function buatVideo(_: Hasil, f: FormData): Promise<Hasil> {
  const admin = await wajibAdmin();
  const jenis = teks(f, "jenis") === "serial" ? "serial" : "film";
  const tmdbId = Number(teks(f, "tmdbId"));
  const musim = jenis === "serial" ? Number(teks(f, "musim")) : null;
  const episode = jenis === "serial" ? Number(teks(f, "episode")) : null;
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return { galat: "ID TMDB harus angka." };
  if (jenis === "serial" && !(Number.isInteger(musim) && musim! > 0 && Number.isInteger(episode) && episode! > 0)) {
    return { galat: "Serial memerlukan nomor musim dan episode." };
  }
  const detail = await ambilDetail(jenis, tmdbId).catch(() => null);
  if (!detail) return { galat: "Judul dengan ID itu tidak ditemukan di TMDB." };

  const { data, error } = await db()
    .from("video")
    .insert({ jenis, tmdb_id: tmdbId, musim, episode, judul: detail.judul })
    .select("id")
    .single();
  if (error) return { galat: error.code === "23505" ? "Video untuk judul ini sudah ada." : "Gagal menyimpan." };
  await catat(admin, "buat-video", data.id, { judul: detail.judul });
  redirect(`/admin/video/${data.id}`);
}

/** Isi berkas diperiksa, bukan hanya nama atau tipe yang dikirim browser. */
function jenisBukti(isi: Buffer) {
  if (isi.subarray(0, 5).toString() === "%PDF-") return { ext: "pdf", tipe: "application/pdf" };
  if (isi.subarray(0, 4).toString("hex") === "89504e47") return { ext: "png", tipe: "image/png" };
  if (isi.subarray(0, 3).toString("hex") === "ffd8ff") return { ext: "jpg", tipe: "image/jpeg" };
  return null;
}

export async function tambahIzin(_: Hasil, f: FormData): Promise<Hasil> {
  const admin = await wajibAdmin();
  const videoId = idVideo(f);
  const pemegang = teks(f, "pemegang");
  const nomor = teks(f, "nomor");
  const wilayah = [...new Set(teks(f, "wilayah").toUpperCase().split(/[\s,]+/).filter(Boolean))];
  const mulai = teks(f, "mulai");
  const berakhir = teks(f, "berakhir");
  const berkas = f.get("bukti");

  if (!pemegang || !nomor) return { galat: "Pemegang hak dan nomor dokumen wajib diisi." };
  if (!wilayah.length || !wilayah.every((w) => w === "DUNIA" || /^[A-Z]{2}$/.test(w))) return { galat: "Wilayah berupa kode negara (mis. ID) atau DUNIA." };
  if (![mulai, berakhir].every((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)) || berakhir < mulai) return { galat: "Periksa tanggal mulai dan berakhir." };
  if (!(berkas instanceof File) || !berkas.size) return { galat: "Unggah dokumen bukti izin." };
  if (berkas.size > 8 * 1024 * 1024) return { galat: "Bukti izin maksimal 8 MB." };
  const isi = Buffer.from(await berkas.arrayBuffer());
  const jenis = jenisBukti(isi);
  if (!jenis) return { galat: "Bukti izin harus PDF, PNG, atau JPG." };

  const jalur = `${videoId}/${randomUUID()}.${jenis.ext}`;
  const bucket = db().storage.from("bukti-izin");
  const unggah = await bucket.upload(jalur, isi, { contentType: jenis.tipe });
  if (unggah.error) return { galat: "Bukti izin gagal diunggah." };
  const { error } = await db()
    .from("izin")
    .insert({ video_id: videoId, pemegang_hak: pemegang, nomor_dokumen: nomor, wilayah, mulai, berakhir, bukti_path: jalur });
  if (error) {
    await bucket.remove([jalur]);
    return { galat: "Data izin gagal disimpan." };
  }
  await catat(admin, "tambah-izin", videoId, { pemegang, nomor, wilayah, mulai, berakhir });
  revalidatePath(`/admin/video/${videoId}`);
  return { pesan: "Izin disimpan." };
}

export async function cabutIzin(_: Hasil, f: FormData): Promise<Hasil> {
  const admin = await wajibAdmin();
  const videoId = idVideo(f);
  const izinId = teks(f, "izinId");
  if (!UUID.test(izinId)) return { galat: "Izin tidak sah." };
  const { error } = await db().from("izin").update({ dicabut: new Date().toISOString() }).eq("id", izinId).eq("video_id", videoId);
  if (error) return { galat: "Izin gagal dicabut." };
  await catat(admin, "cabut-izin", videoId, { izinId });
  revalidatePath(`/admin/video/${videoId}`);
  return { pesan: "Izin dicabut." };
}

export async function ubahStatus(_: Hasil, f: FormData): Promise<Hasil> {
  const admin = await wajibAdmin();
  const videoId = idVideo(f);
  const status = teks(f, "status");
  if (status !== "terbit" && status !== "diturunkan") return { galat: "Status tidak sah." };
  // Database menolak "terbit" tanpa video siap dan izin aktif.
  const { error } = await db().from("video").update({ status }).eq("id", videoId);
  if (error) return { galat: error.code === "23514" ? "Belum bisa terbit: video harus siap dan punya izin aktif berbukti." : "Status gagal diubah." };
  await catat(admin, status === "terbit" ? "terbitkan" : "turunkan", videoId);
  revalidatePath(`/admin/video/${videoId}`);
  return { pesan: status === "terbit" ? "Video terbit." : "Video diturunkan." };
}

export async function unggahSubtitle(_: Hasil, f: FormData): Promise<Hasil> {
  const admin = await wajibAdmin();
  const videoId = idVideo(f);
  const bahasa = teks(f, "bahasa").toLowerCase();
  const label = teks(f, "label").slice(0, 40);
  const berkas = f.get("berkas");
  if (!/^[a-z]{2,3}$/.test(bahasa) || !label) return { galat: "Isi kode bahasa (mis. id) dan label." };
  if (!(berkas instanceof File) || !berkas.size || berkas.size > 2 * 1024 * 1024) return { galat: "Pilih berkas WebVTT maksimal 2 MB." };
  const isi = await berkas.text();
  if (!isi.replace(/^\uFEFF/, "").startsWith("WEBVTT")) return { galat: "Berkas bukan WebVTT yang sah." };

  await penyimpanan().simpanSubtitle(videoId, bahasa, isi);
  const { error } = await db().from("subtitle").upsert({ video_id: videoId, bahasa, label }, { onConflict: "video_id,bahasa" });
  if (error) return { galat: "Subtitle gagal disimpan." };
  await catat(admin, "unggah-subtitle", videoId, { bahasa });
  revalidatePath(`/admin/video/${videoId}`);
  return { pesan: "Subtitle disimpan." };
}

/** Tautan sementara ke dokumen privat. */
export async function lihatBukti(f: FormData) {
  const admin = await wajibAdmin();
  const izinId = teks(f, "izinId");
  if (!UUID.test(izinId)) return;
  const { data } = await db().from("izin").select("bukti_path, video_id").eq("id", izinId).maybeSingle();
  if (!data) return;
  const tautan = await db().storage.from("bukti-izin").createSignedUrl(data.bukti_path, 60);
  if (tautan.error) return;
  await catat(admin, "lihat-bukti", data.video_id, { izinId });
  redirect(tautan.data.signedUrl);
}
