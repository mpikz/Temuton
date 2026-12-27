import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Pemutar } from "@/components/pemutar/Pemutar";
import { Pesan } from "@/components/Pesan";
import { episodeTayang, videoTayang, wilayahIzin } from "@/lib/izin";
import { buatToken, rahasiaMedia } from "@/lib/media/tanda";
import { wilayahDiizinkan } from "@/lib/media/wilayah";
import { db } from "@/lib/supabase/layanan";
import { UUID } from "@/lib/video/jalur";

export const metadata: Metadata = { title: "Tonton", robots: { index: false } };
export const dynamic = "force-dynamic";

async function HalamanBerizin({ videoId }: { videoId: string }) {
  const video = await videoTayang(videoId);
  if (!video) return <Pesan judul="Video tidak tersedia" isi="Judul ini tidak bisa diputar saat ini." beranda />;
  if (!wilayahDiizinkan(await headers(), await wilayahIzin(video.id))) {
    return <Pesan judul="Tidak tersedia di wilayah Anda" beranda />;
  }
  const rahasia = rahasiaMedia();
  if (!rahasia) return <Pesan judul="Pemutar belum dikonfigurasi" isi="Isi MEDIA_SIGNING_SECRET (minimal 32 karakter)." />;

  const dasar = `/media/${buatToken(video.id, rahasia)}/${video.id}`;
  const { data: subtitle } = await db().from("subtitle").select("bahasa, label").eq("video_id", video.id).order("bahasa");
  const episode = video.jenis === "serial" ? await episodeTayang(video.tmdb_id) : [];

  return (
    <div className="space-y-4 px-(--tepi) py-4">
      <Link href={`/${video.jenis}/${video.tmdb_id}`} className="inline-block text-aksi text-teks-2 hover:text-teks">
        ← Kembali ke detail
      </Link>
      <h1 className="text-rak">
        {video.judul}
        {video.musim && ` — Musim ${video.musim}, Episode ${video.episode}`}
      </h1>
      <Pemutar
        key={video.id}
        judul={video.judul}
        src={`${dasar}/master.m3u8`}
        subtitle={(subtitle ?? []).map((s) => ({ bahasa: s.bahasa, label: s.label, src: `${dasar}/sub/${s.bahasa}.vtt` }))}
      />
      {episode.length > 1 && (
        <nav aria-label="Episode lain">
          <ul className="flex flex-wrap gap-2">
            {episode.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/tonton/${e.id}`}
                  aria-current={e.id === video.id ? "page" : undefined}
                  className="block rounded-kartu bg-tombol px-3 py-2 text-sm aria-[current=page]:bg-aktif"
                >
                  M{e.musim} E{e.episode}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

export default async function Tonton({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  if (!UUID.test(videoId)) {
    return <Pesan judul="Video tidak tersedia" isi="Alamat video tidak dikenal." beranda />;
  }
  return <HalamanBerizin videoId={videoId} />;
}
