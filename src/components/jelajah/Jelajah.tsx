import { Muncul } from "@/components/Muncul";
import { Pesan, PesanGalat } from "@/components/Pesan";
import { bacaFilter, MIN_SUARA, parameterTmdb } from "@/lib/jelajah";
import { hariIni } from "@/lib/tanggal";
import { ambilGenre, ambilJelajahBanyak, ambilLayanan } from "@/lib/tmdb/queries";
import type { Jenis } from "@/lib/tmdb/types";
import { FilterJelajah } from "./Filter";
import { GridKartu } from "./GridKartu";
import { Halaman } from "./Halaman";

type Props = { judul: string; kueri: Record<string, string | string[] | undefined>; jenis?: Jenis };

export async function Jelajah({ judul, kueri, jenis }: Props) {
  const filter = bacaFilter(kueri, jenis);
  const [hasil, genre, layanan] = await Promise.allSettled([
    ambilJelajahBanyak(filter.jenis, parameterTmdb(filter), filter.halaman),
    ambilGenre(filter.jenis),
    ambilLayanan(),
  ]);

  const parameter = new URLSearchParams(Object.entries(kueri).filter((e): e is [string, string] => typeof e[1] === "string"));

  return (
    <div className="space-y-6 px-(--tepi) py-6">
      <Muncul arah="kiri"><h1 className="text-hero">{judul}</h1></Muncul>
      <FilterJelajah
        filter={filter}
        genre={genre.status === "fulfilled" ? genre.value : []}
        layanan={layanan.status === "fulfilled" ? layanan.value.slice(0, 60) : []}
        jenisTetap={!!jenis}
        tahunIni={Number(hariIni().slice(0, 4))}
      />
      {filter.urut === "rating" && <p className="text-sm text-teks-2">Hanya judul dengan minimal {MIN_SUARA} suara.</p>}

      {hasil.status === "rejected" ? (
        <PesanGalat galat={hasil.reason} />
      ) : hasil.value.hasil.length === 0 ? (
        <Pesan judul="Tidak ada judul yang cocok" isi="Ubah atau hapus filter." />
      ) : (
        <>
          <GridKartu daftar={hasil.value.hasil} kelompok={JSON.stringify({ ...filter, halaman: 0 })} halaman={filter.halaman} />
          <Halaman halaman={filter.halaman} total={hasil.value.totalHalaman} kueri={parameter.toString()} />
        </>
      )}
    </div>
  );
}
