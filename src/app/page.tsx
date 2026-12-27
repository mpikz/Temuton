import { Beranda } from "@/components/beranda/Beranda";
import { Hero } from "@/components/hero/Hero";
import { ambilJudulBerizin } from "@/lib/izin";
import { parameterTmdb, type Filter } from "@/lib/jelajah";
import { statusJudul } from "@/lib/status";
import { GalatTmdb } from "@/lib/tmdb/client";
import {
  ambilAnime,
  ambilFilmIndonesia,
  ambilHero,
  ambilJelajahBanyak,
  ambilKDrama,
  ambilLayanan,
  ambilTop10,
  ambilTrending,
} from "@/lib/tmdb/queries";

export const dynamic = "force-dynamic";

// Layanan yang paling dikenal ditaruh paling atas; sisanya mengikuti urutan dari sumber data.
const UTAMA = ["Netflix", "Disney Plus", "Amazon Prime Video", "Vidio", "HBO Max", "Viu", "Apple TV", "Catchplay"];
const peringkat = (nama: string) => (UTAMA.indexOf(nama) + 1 || UTAMA.length + 1);

/** Isi rak satu layanan, film dan serial. */
const isiRak = async (layanan: number) => {
  const ambil = async (jenis: "film" | "serial") => {
    const f: Filter = { jenis, urut: "populer", layanan: String(layanan), halaman: 1 };
    return ambilJelajahBanyak(jenis, parameterTmdb(f));
  };
  const [film, serial] = await Promise.all([ambil("film"), ambil("serial")]);
  return {
    film: film.hasil,
    serial: serial.hasil,
    lanjut: { film: film.totalHalaman > 1, serial: serial.totalHalaman > 1 },
  };
};

export default async function HalamanBeranda() {
  let gagal = 0;
  let belumDiatur = false;
  // Satu sumber yang gagal hanya menyembunyikan raknya, bukan seluruh halaman.
  const aman = <T,>(janji: Promise<T>, kosong: T) =>
    janji.catch((e: unknown) => {
      gagal++;
      if (e instanceof GalatTmdb && e.jenis === "belum-dikonfigurasi") belumDiatur = true;
      return kosong;
    });

  const [hero, top10, layanan, berizin, filmIndonesia, anime, kdrama, film, serial] = await Promise.all([
    aman(ambilHero().then((d) => Promise.all(d.map(async (f) => ({ ...f, tombol: await statusJudul(f) })))), []),
    aman(ambilTop10(), { semua: [], film: [], serial: [] }),
    aman(ambilLayanan(), []),
    aman(ambilJudulBerizin(), []),
    aman(ambilFilmIndonesia(), []),
    aman(ambilAnime(), []),
    aman(ambilKDrama(), []),
    aman(ambilTrending("film"), []),
    aman(ambilTrending("serial"), []),
  ]);
  // Satu rak per layanan streaming, di bawah Trending. Rak yang kosong tidak ditampilkan.
  const perLayanan = await Promise.all(
    layanan
      .filter((l) => l.logo)
      .sort((a, b) => peringkat(a.nama) - peringkat(b.nama))
      .slice(0, 12)
      .map(async (l) => {
        const isi = await aman(isiRak(l.id), { film: [], serial: [], lanjut: { film: false, serial: false } });
        const semua = [...isi.film, ...isi.serial].sort((x, y) => y.popularitas - x.popularitas).slice(0, 50);
        return { judul: l.nama, semua, ...isi, tautan: `/jelajah?layanan=${l.id}` };
      }),
  );
  // Rak dengan segelintir judul terlihat kosong, jadi dilewati.
  const rakLayanan = perLayanan.filter((r) => r.semua.length >= 5);

  const kosong = [hero, top10.semua, filmIndonesia, anime, kdrama, film, serial].every((d) => d.length === 0);

  if (belumDiatur || kosong) {
    return (
      <div role="alert" className="grid min-h-[80dvh] place-content-center gap-3 p-6 text-center">
        <h1 className="text-rak">
          {belumDiatur ? "TMDB belum dikonfigurasi" : gagal ? "Katalog gagal dimuat" : "Katalog masih kosong"}
        </h1>
        <p className="max-w-145 text-teks-2">
          {belumDiatur
            ? "Isi TMDB_READ_ACCESS_TOKEN di berkas .env.local, lalu jalankan ulang server."
            : "Coba muat ulang halaman beberapa saat lagi."}
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Beranda Temuton</h1>
      {hero.length > 0 && <Hero daftar={hero} />}
      {gagal > 0 && (
        <p role="status" className="px-(--tepi) pt-4 text-teks-2">
          Sebagian daftar gagal dimuat.
        </p>
      )}
      <Beranda
        data={{
          top10,
          layanan: layanan.filter((l) => l.logo).sort((a, b) => peringkat(a.nama) - peringkat(b.nama)).slice(0, 16),
          berizin,
          filmIndonesia,
          anime,
          kdrama,
          trending: { film, serial },
          perLayanan: rakLayanan,
        }}
      />
    </>
  );
}
