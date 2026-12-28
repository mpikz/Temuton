import { Muncul } from "@/components/Muncul";
import { TombolKembali } from "@/components/TombolKembali";
import Image from "next/image";
import { notFound } from "next/navigation";
import { GridKartu } from "@/components/jelajah/GridKartu";
import { Pesan, PesanGalat } from "@/components/Pesan";
import { GalatTmdb } from "@/lib/tmdb/client";
import { gambarTmdb } from "@/lib/tmdb/image";
import { ambilPemeran } from "@/lib/tmdb/queries";

export default async function Halaman({ params }: { params: Promise<{ id: string }> }) {
  let p;
  try {
    p = await ambilPemeran(Number((await params).id));
  } catch (galat) {
    if (galat instanceof GalatTmdb && galat.jenis === "tidak-ditemukan") notFound();
    return <PesanGalat galat={galat} />;
  }
  return (
    <div className="space-y-6 px-(--tepi) py-6">
      <TombolKembali />
      <div className="flex items-center gap-4">
        {p.foto && (
          <span data-tujuan className="relative block aspect-2/3 w-20 shrink-0 overflow-hidden rounded-kartu ring-2 ring-aktif md:w-28">
            <Image src={gambarTmdb(p.foto, "w500")} alt="" fill sizes="(min-width: 768px) 112px, 80px" loading="eager" className="object-cover" />
          </span>
        )}
        <Muncul arah="kiri"><h1 className="text-2xl font-bold md:text-4xl">{p.nama}</h1></Muncul>
      </div>
      {p.karya.length ? <GridKartu daftar={p.karya} /> : <Pesan judul="Belum ada karya yang tercatat" />}
    </div>
  );
}
