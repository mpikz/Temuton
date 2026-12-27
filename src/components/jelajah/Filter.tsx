"use client";

import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Pilihan } from "@/components/Pilihan";
import { NEGARA, URUTAN, type Filter } from "@/lib/jelajah";

type Pilihan = { id: number; nama: string };
type Props = { filter: Filter; genre: Pilihan[]; layanan: Pilihan[]; jenisTetap: boolean; tahunIni: number };

const JENIS = [
  ["film", "Film"],
  ["serial", "Serial"],
] as const;

export function FilterJelajah({ filter, genre, layanan, jenisTetap, tahunIni }: Props) {
  const router = useRouter();
  const path = usePathname();
  const [memuat, mulai] = useTransition();

  // Semua pilihan disimpan di URL; halaman kembali ke 1 saat filter berubah.
  const ubah = (kunci: string, nilai: string) => {
    const q = new URLSearchParams(window.location.search);
    if (nilai) q.set(kunci, nilai);
    else q.delete(kunci);
    q.delete("halaman");
    // Daftar genre film dan serial berbeda.
    if (kunci === "jenis") q.delete("genre");
    mulai(() => router.push(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }));
  };

  const adaFilter = !!(filter.genre || filter.tahun || filter.negara || filter.layanan || filter.urut !== "populer");

  const chip = (aktif: boolean) =>
    `min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${aktif ? "border-transparent bg-aktif text-teks" : "border-teks/10 bg-tombol text-teks-2 hover:bg-aktif hover:text-teks"}`;
  // Ponsel: digeser menyamping dengan tepi memudar. Layar lebar: turun baris, tidak ada yang terpotong.
  const barisGenre =
    "-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-40px),transparent)] [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:[mask-image:none]";

  return (
    <div role="group" aria-label="Urutkan dan saring" aria-busy={memuat} className="space-y-4 rounded-2xl border border-teks/10 bg-tint/60 p-4">
      {!jenisTetap && (
        <div role="group" aria-label="Jenis" className="inline-flex gap-1 rounded-full bg-tombol p-1">
          {JENIS.map(([nilai, teks]) => (
            <button
              key={nilai}
              type="button"
              aria-pressed={filter.jenis === nilai}
              onClick={() => ubah("jenis", nilai)}
              className={`min-h-9 cursor-pointer rounded-full px-5 text-sm font-semibold ${filter.jenis === nilai ? "bg-aktif" : "text-teks-2 hover:text-teks"}`}
            >
              {teks}
            </button>
          ))}
        </div>
      )}

      {genre.length > 0 && (
        <div role="group" aria-label="Genre" className={barisGenre}>
          <button type="button" aria-pressed={!filter.genre} onClick={() => ubah("genre", "")} className={chip(!filter.genre)}>
            Semua genre
          </button>
          {genre.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={filter.genre === String(g.id)}
              onClick={() => ubah("genre", String(g.id))}
              className={chip(filter.genre === String(g.id))}
            >
              {g.nama}
            </button>
          ))}
        </div>
      )}

      {/* Ponsel: dua kolom sama lebar. Layar lebar: berderet. */}
      <div className="grid grid-cols-2 items-center gap-2 border-t border-teks/10 pt-4 md:flex md:flex-wrap [&>[aria-haspopup]]:min-w-0 [&>[aria-haspopup]]:justify-between max-md:[&>[aria-haspopup]]:gap-1 max-md:[&>[aria-haspopup]]:px-3 max-md:[&>[aria-haspopup]]:text-[13px] max-[359px]:grid-cols-1">
        <Pilihan label="Urutkan" nilai={filter.urut} opsi={[...URUTAN]} onUbah={(v) => ubah("urut", v)} disorot={filter.urut !== "populer"} />
        <Pilihan
          label="Tahun"
          kolom={4}
          nilai={filter.tahun ?? ""}
          opsi={[["", "Semua"], ...Array.from({ length: tahunIni - 1969 }, (_, i) => [String(tahunIni - i), String(tahunIni - i)] as const)]}
          onUbah={(v) => ubah("tahun", v)}
          disorot={!!filter.tahun}
        />
        <Pilihan label="Negara" nilai={filter.negara ?? ""} opsi={[["", "Semua"], ...NEGARA]} onUbah={(v) => ubah("negara", v)} disorot={!!filter.negara} />
        <Pilihan
          label="Layanan"
          kolom={2}
          nilai={filter.layanan ?? ""}
          opsi={[["", "Semua"], ...layanan.map((l) => [String(l.id), l.nama] as const)]}
          onUbah={(v) => ubah("layanan", v)}
          disorot={!!filter.layanan}
        />
        {adaFilter && (
          <button
            type="button"
            onClick={() => mulai(() => router.push(jenisTetap ? path : `${path}?jenis=${filter.jenis}`, { scroll: false }))}
            className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-sm text-teks-2 hover:text-teks"
          >
            <X aria-hidden size={16} />
            Hapus filter
          </button>
        )}
        {memuat && (
          <p role="status" className="shrink-0 text-sm text-teks-2">
            Memuat…
          </p>
        )}
      </div>
    </div>
  );
}
