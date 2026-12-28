import type { Metadata } from "next";
import { headers } from "next/headers";
import { Pemutar } from "@/components/pemutar/Pemutar";
import { PemutarVidstuck } from "@/components/pemutar/PemutarVidstuck";
import { Pesan } from "@/components/Pesan";
import { episodeTayang, videoTayang, wilayahIzin } from "@/lib/izin";
import { buatToken, rahasiaMedia } from "@/lib/media/tanda";
import { wilayahDiizinkan } from "@/lib/media/wilayah";
import { db } from "@/lib/supabase/layanan";
import { gambarTmdb } from "@/lib/tmdb/image";
import { ambilDetail } from "@/lib/tmdb/queries";
import { UUID } from "@/lib/video/jalur";

export const metadata: Metadata = { title: "Tonton", robots: { index: false } };
export const dynamic = "force-dynamic";

type SlugStream = { jenis: "film" | "serial"; id: number; musim?: number; episode?: number };

/** /tonton/film-<tmdb> atau /tonton/serial-<tmdb>-<musim>-<episode>: pemutar embed vidstuck.cc. */
function uraiSlug(videoId: string): SlugStream | null {
  const film = /^film-(\d{1,9})$/.exec(videoId);
  if (film) return { jenis: "film", id: Number(film[1]) };
  const serial = /^serial-(\d{1,9})-(\d{1,3})-(\d{1,4})$/.exec(videoId);
  if (serial) {
    return { jenis: "serial", id: Number(serial[1]), musim: Number(serial[2]), episode: Number(serial[3]) };
  }
  return null;
}

function HalamanStream({ slug }: { slug: SlugStream }) {
  const tautanBalik = slug.jenis === "film" ? `/film/${slug.id}` : `/serial/${slug.id}`;
  const judul =
    slug.jenis === "serial"
      ? `Serial ${slug.id} — Musim ${slug.musim}, Episode ${slug.episode}`
      : `Film ${slug.id}`;

  return (
    <PemutarVidstuck
      jenis={slug.jenis}
      id={slug.id}
      musim={slug.musim}
      episode={slug.episode}
      judul={judul}
      tautanBalik={tautanBalik}
    />
  );
}

async function HalamanBerizin({ videoId }: { videoId: string }) {
  const video = await videoTayang(videoId);
  if (!video) return <Pesan judul="Video tidak tersedia" isi="Judul ini tidak bisa diputar saat ini." beranda />;
  if (!wilayahDiizinkan(await headers(), await wilayahIzin(video.id))) {
    return <Pesan judul="Tidak tersedia di wilayah Anda" beranda />;
  }
  const rahasia = rahasiaMedia();
  if (!rahasia) return <Pesan judul="Pemutar belum dikonfigurasi" isi="Isi MEDIA_SIGNING_SECRET (minimal 32 karakter)." />;

  const dasar = `/media/${buatToken(video.id, rahasia)}/${video.id}`;
  const [{ data: subtitle }, episode, detail] = await Promise.all([
    db().from("subtitle").select("bahasa, label").eq("video_id", video.id).order("bahasa"),
    video.jenis === "serial" ? episodeTayang(video.tmdb_id) : Promise.resolve([]),
    ambilDetail(video.jenis, video.tmdb_id).catch(() => null),
  ]);

  const subjudul = video.musim ? `Musim ${video.musim}, Episode ${video.episode}` : undefined;

  return (
    <Pemutar
      key={video.id}
      judul={video.judul}
      subjudul={subjudul}
      logo={detail?.logo ? gambarTmdb(detail.logo, "w500") : null}
      backdrop={detail?.backdrop ? gambarTmdb(detail.backdrop, "w1280") : null}
      genre={detail?.genre.map((g) => g.nama) ?? []}
      tautanBalik={`/${video.jenis}/${video.tmdb_id}`}
      src={`${dasar}/master.m3u8`}
      subtitle={(subtitle ?? []).map((s) => ({ bahasa: s.bahasa, label: s.label, src: `${dasar}/sub/${s.bahasa}.vtt` }))}
      navigasiEpisode={
        episode.length > 1
          ? {
              daftar: episode.map((e) => ({
                id: e.id,
                label: `M${e.musim} E${e.episode}`,
                aktif: e.id === video.id,
              })),
            }
          : undefined
      }
    />
  );
}

export default async function Tonton({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  const slug = uraiSlug(videoId);
  if (slug) return <HalamanStream slug={slug} />;
  if (!UUID.test(videoId)) {
    return <Pesan judul="Video tidak tersedia" isi="Alamat video tidak dikenal." beranda />;
  }
  return <HalamanBerizin videoId={videoId} />;
}
