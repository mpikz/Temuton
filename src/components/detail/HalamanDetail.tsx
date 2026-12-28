import { Star } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TombolDaftar } from "@/components/aksi/TombolDaftar";
import { Magnet } from "@/components/aksi/Magnet";
import { TombolUtama } from "@/components/aksi/TombolUtama";
import { Kartu } from "@/components/beranda/Kartu";
import { Rak } from "@/components/beranda/Rak";
import { Muncul } from "@/components/Muncul";
import { TombolKembali } from "@/components/TombolKembali";
import { PesanGalat } from "@/components/Pesan";
import { statusJudul } from "@/lib/status";
import { belumRilis, formatDurasi, formatTanggal } from "@/lib/tanggal";
import { GalatTmdb } from "@/lib/tmdb/client";
import { gambarTmdb } from "@/lib/tmdb/image";
import { ambilDetail, ambilEpisode } from "@/lib/tmdb/queries";
import type { Detail, Jenis } from "@/lib/tmdb/types";
import { DaftarEpisode } from "./Episode";
import { KartuPemeran } from "./KartuPemeran";
import { TrailerLatar } from "./TrailerLatar";

export async function metaDetail(jenis: Jenis, id: string): Promise<Metadata> {
  try {
    const d = await ambilDetail(jenis, Number(id));
    return { title: d.judul, description: d.sinopsis.slice(0, 160) };
  } catch {
    return { title: jenis === "film" ? "Film" : "Serial" };
  }
}

export async function HalamanDetail({ jenis, id }: { jenis: Jenis; id: string }) {
  let d: Detail;
  try {
    d = await ambilDetail(jenis, Number(id));
  } catch (galat) {
    if (galat instanceof GalatTmdb && galat.jenis === "tidak-ditemukan") notFound();
    return <PesanGalat galat={galat} />;
  }

  const tombol = await statusJudul(d);
  const episode = d.musim.length ? await ambilEpisode(d.id, d.musim[0].nomor).catch(() => null) : null;
  const segera = belumRilis(d.tanggalRilis);

  return (
    <article className="relative space-y-10 pb-12">
      <TombolKembali className="absolute top-4 left-(--tepi) z-30" />
      <header className="relative isolate flex flex-col justify-end md:min-h-[70vh]">
        <TrailerLatar
          videoId={d.trailerYoutube}
          backdrop={d.backdrop ? gambarTmdb(d.backdrop, "w1280") : null}
          judul={d.judul}
        />

        <div data-teks-detail className="max-w-145 space-y-3 px-(--tepi) pt-4">
          {segera && (
            <p className="text-aksi text-aksen">Segera · {formatTanggal(d.tanggalRilis!)}</p>
          )}
          {d.logo ? (
            <h1 className="relative h-24 w-full max-w-112 md:h-32">
              <Image src={gambarTmdb(d.logo, "w500")} alt={d.judul} fill sizes="448px" className="object-contain object-left-bottom" />
            </h1>
          ) : (
            <h1 className="text-hero">{d.judul}</h1>
          )}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-teks-2">
            {d.usia && <span className="rounded bg-usia-latar px-2 py-0.5 text-usia">{d.usia}</span>}
            {d.jumlahSuara > 0 && (
              <span className="flex items-center gap-1">
                <Star aria-hidden size={14} />
                <span className="sr-only">Rating </span>
                {d.rating.toFixed(1)}/10
              </span>
            )}
            {d.tanggalRilis && <span>{d.tanggalRilis.slice(0, 4)}</span>}
            {d.durasi ? <span>{formatDurasi(d.durasi)}{jenis === "serial" && " per episode"}</span> : null}
            {d.musim.length > 0 && <span>{d.musim.length} musim</span>}
          </p>
          <ul aria-label="Genre" className="flex flex-wrap gap-2">
            {d.genre.map((g) => (
              <li key={g.id}>
                <Link href={`/jelajah?jenis=${jenis}&genre=${g.id}`} className="block rounded-kartu bg-tombol px-3 py-1 text-sm hover:bg-aktif">
                  {g.nama}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex gap-3 pt-2">
            <Magnet className="flex-1 md:flex-none">
              <TombolUtama tombol={tombol} judul={d.judul} />
            </Magnet>
            <TombolDaftar judul={{ id: d.id, jenis: d.jenis, judul: d.judul, poster: d.poster, backdrop: d.backdrop, tanggalRilis: d.tanggalRilis, rating: d.rating, jumlahSuara: d.jumlahSuara }} />
          </div>
        </div>
      </header>

      <Muncul>
        <section aria-label="Sinopsis" className="space-y-2 px-(--tepi)">
          <h2 className="text-rak">Sinopsis</h2>
          <p className="text-deskripsi text-teks-2">{d.sinopsis || "Sinopsis belum tersedia."}</p>
        </section>
      </Muncul>

      {jenis === "serial" &&
        (d.musim.length ? (
          <Muncul>
            <DaftarEpisode idSerial={d.id} musim={d.musim} awal={episode} backdrop={d.backdrop} />
          </Muncul>
        ) : (
          <p className="px-(--tepi) text-teks-2">Belum ada daftar episode.</p>
        ))}

      {d.pemeran.length > 0 && (
        <Rak judul="Pemeran">
          {d.pemeran.map((p, i) => (
            <li key={p.id} className="w-22 shrink-0 snap-start md:w-28">
              <KartuPemeran pemeran={p} urutan={i} />
            </li>
          ))}
        </Rak>
      )}

      {d.serupa.length > 0 && (
        <Muncul>
          <Rak judul="Judul serupa">
            {d.serupa.map((j) => (
              <li key={j.id} className="w-(--lebar-poster) shrink-0 snap-start">
                <Kartu judul={j} />
              </li>
            ))}
          </Rak>
        </Muncul>
      )}
    </article>
  );
}
