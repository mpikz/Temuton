import { Beranda } from "@/components/beranda/Beranda";
import { Hero } from "@/components/hero/Hero";
import { ambilJudulBerizin } from "@/lib/izin";
import { statusJudul } from "@/lib/status";
import { GalatTmdb } from "@/lib/tmdb/client";
import {
  ambilAnime,
  ambilCDrama,
  ambilFilmIndonesia,
  ambilHero,
  ambilJDrama,
  ambilKDrama,
  ambilKMovie,
  ambilLayanan,
  ambilPinoyMovie,
  ambilTop10,
  ambilTrending,
} from "@/lib/tmdb/queries";

export const dynamic = "force-dynamic";

// Layanan yang paling dikenal ditaruh paling atas; sisanya mengikuti urutan dari sumber data.
const UTAMA = ["Netflix", "Disney Plus", "Amazon Prime Video", "Vidio", "HBO Max", "Viu", "Apple TV", "Catchplay"];
const peringkat = (nama: string) => (UTAMA.indexOf(nama) + 1 || UTAMA.length + 1);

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

  const [hero, top10, layanan, berizin, film, serial, filmIndonesia, anime, kdrama, kmovie, jdrama, cdrama, pinoyMovie] =
    await Promise.all([
      aman(ambilHero().then((d) => Promise.all(d.map(async (f) => ({ ...f, tombol: await statusJudul(f) })))), []),
      aman(ambilTop10(), { semua: [], film: [], serial: [] }),
      aman(ambilLayanan(), []),
      aman(ambilJudulBerizin(), []),
      aman(ambilTrending("film"), []),
      aman(ambilTrending("serial"), []),
      aman(ambilFilmIndonesia(), []),
      aman(ambilAnime(), []),
      aman(ambilKDrama(), []),
      aman(ambilKMovie(), []),
      aman(ambilJDrama(), []),
      aman(ambilCDrama(), []),
      aman(ambilPinoyMovie(), []),
    ]);

  const kosong = [hero, top10.semua, film, serial, filmIndonesia, anime, kdrama, kmovie, jdrama, cdrama, pinoyMovie].every(
    (d) => d.length === 0,
  );

  if (belumDiatur || kosong) {
    return (
      <div role="alert" className="grid min-h-[80dvh] place-content-center gap-3 p-6 text-center">
        <h1 className="text-rak">
          {belumDiatur ? "TMDB belum dikonfigurasi" : gagal ? "Katalog gagal dimuat" : "Katalog masih kosong"}
        </h1>
        <p className="max-w-145 text-teks-2">
          {belumDiatur
            ? "Isi TMDB_READ_ACCESS_TOKEN atau TMDB_API_KEY di berkas .env.local, lalu jalankan ulang server."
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
          trending: { film, serial },
          filmIndonesia,
          anime,
          kdrama,
          kmovie,
          jdrama,
          cdrama,
          pinoyMovie,
        }}
      />
    </>
  );
}
