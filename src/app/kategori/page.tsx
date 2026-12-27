import { Muncul } from "@/components/Muncul";
import type { Metadata } from "next";
import Link from "next/link";
import { KisiGenre } from "@/components/jelajah/KisiGenre";
import { Pesan, PesanGalat } from "@/components/Pesan";
import { ambilGenre, ambilJelajah } from "@/lib/tmdb/queries";
import type { Jenis } from "@/lib/tmdb/types";

export const metadata: Metadata = { title: "Kategori" };
export const dynamic = "force-dynamic";

const JENIS = [
  ["film", "Film"],
  ["serial", "Serial"],
] as const;

/** Tiap genre memakai backdrop judul populernya, tanpa mengulang gambar. */
async function genreBergambar(jenis: Jenis) {
  const genre = await ambilGenre(jenis);
  const populer = await Promise.allSettled(
    genre.map((g) => ambilJelajah(jenis, { with_genres: g.id, sort_by: "popularity.desc" })),
  );
  const terpakai = new Set<string>();
  return genre.map((g, i) => {
    const h = populer[i];
    const hasil = h.status === "fulfilled" ? h.value.hasil : [];
    // Bila semua gambarnya sudah terpakai, lebih baik mengulang daripada ubin kosong.
    const gambar = (hasil.find((j) => !terpakai.has(j.backdrop!)) ?? hasil[0])?.backdrop ?? null;
    if (gambar) terpakai.add(gambar);
    return { ...g, gambar };
  });
}

export default async function Kategori({ searchParams }: { searchParams: Promise<{ jenis?: string | string[] }> }) {
  const jenis: Jenis = (await searchParams).jenis === "serial" ? "serial" : "film";
  let daftar: Awaited<ReturnType<typeof genreBergambar>> | undefined;
  let galat: unknown;
  try {
    daftar = await genreBergambar(jenis);
  } catch (e) {
    galat = e;
  }

  return (
    <div className="space-y-6 px-(--tepi) py-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Muncul arah="kiri"><h1 className="text-hero">Kategori</h1></Muncul>
          <p className="mt-1 text-teks-2">Pilih genre untuk mulai menjelajah.</p>
        </div>
        <nav aria-label="Jenis kategori" className="inline-flex gap-1 rounded-full bg-tombol p-1">
          {JENIS.map(([nilai, teks]) => (
            <Link
              key={nilai}
              href={`/kategori?jenis=${nilai}`}
              aria-current={jenis === nilai ? "page" : undefined}
              className="rounded-full px-5 py-2 text-sm font-semibold text-teks-2 hover:text-teks aria-[current=page]:bg-aktif aria-[current=page]:text-teks"
            >
              {teks}
            </Link>
          ))}
        </nav>
      </header>

      {!daftar ? (
        <PesanGalat galat={galat} />
      ) : daftar.length === 0 ? (
        <Pesan judul="Belum ada genre" />
      ) : (
        <KisiGenre daftar={daftar.map((g) => ({ ...g, href: `/jelajah?jenis=${jenis}&genre=${g.id}` }))} />
      )}
    </div>
  );
}
