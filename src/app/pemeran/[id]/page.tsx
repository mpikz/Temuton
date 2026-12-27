import { Muncul } from "@/components/Muncul";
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
      <div className="flex items-center gap-4">
        {p.foto && (
          <span data-tujuan className="block size-24 shrink-0 overflow-hidden rounded-full">
            <Image src={gambarTmdb(p.foto, "w185")} alt="" width={96} height={96} loading="eager" className="size-full object-cover" />
          </span>
        )}
        <Muncul arah="kiri"><h1 className="text-hero">{p.nama}</h1></Muncul>
      </div>
      {p.karya.length ? <GridKartu daftar={p.karya} /> : <Pesan judul="Belum ada karya yang tercatat" />}
    </div>
  );
}
