import type { Metadata } from "next";
import { Pencarian } from "@/components/cari/Pencarian";
import { ambilGenre, ambilTrending } from "@/lib/tmdb/queries";

export const metadata: Metadata = { title: "Cari" };

export default async function Halaman({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  // Isi layar awal; bila gagal, kotak cari tetap berfungsi.
  const [film, serial, genre] = await Promise.allSettled([ambilTrending("film"), ambilTrending("serial"), ambilGenre("film")]);
  const isi = <T,>(h: PromiseSettledResult<T[]>) => (h.status === "fulfilled" ? h.value : []);
  // Selang-seling film dan serial.
  const trending = Array.from({ length: 6 }, (_, i) => [isi(film)[i], isi(serial)[i]]).flat().filter((j) => j?.poster);

  return (
    <div className="px-(--tepi) py-8 md:py-12">
      <Pencarian awal={typeof q === "string" ? q.slice(0, 100) : ""} trending={trending} genre={isi(genre).slice(0, 10)} />
    </div>
  );
}
