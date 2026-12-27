"use client";

import { Bookmark, Clapperboard, Tv, Undo2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Kartu } from "@/components/beranda/Kartu";
import { Pilihan } from "@/components/Pilihan";
import { sisipkanDaftar, ubahDaftar, useDaftarSaya } from "@/lib/daftarSaya";
import { useMuncul, useSaring } from "@/lib/gsap/interaksi";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Jenis, JudulKartu } from "@/lib/tmdb/types";

type Saring = "semua" | Jenis;

const URUTAN: [string, string][] = [
  ["baru", "Terbaru ditambahkan"],
  ["judul", "Judul A–Z"],
  ["rating", "Rating tertinggi"],
  ["tahun", "Rilis terbaru"],
];

const BANDING: Record<string, (a: JudulKartu, b: JudulKartu) => number> = {
  judul: (a, b) => a.judul.localeCompare(b.judul, "id"),
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
  tahun: (a, b) => (b.tanggalRilis ?? "").localeCompare(a.tanggalRilis ?? ""),
};

const kunci = (j: JudulKartu) => `${j.jenis}-${j.id}`;

export function DaftarSaya() {
  const daftar = useDaftarSaya();
  const [saring, setSaring] = useState<Saring>("semua");
  const [urut, setUrut] = useState("baru");
  const [dihapus, setDihapus] = useState<{ judul: JudulKartu; posisi: number } | null>(null);

  const jumlah = {
    semua: daftar?.length ?? 0,
    film: daftar?.filter((j) => j.jenis === "film").length ?? 0,
    serial: daftar?.filter((j) => j.jenis === "serial").length ?? 0,
  };
  // Bila jenis yang dipilih sudah habis dihapus, kembali ke Semua.
  const aktif = jumlah[saring] ? saring : "semua";
  // useSaring membandingkan acuan daftar, jadi hasil saringan harus stabil antar render.
  const tampil = useMemo(() => {
    const hasil = (daftar ?? []).filter((j) => aktif === "semua" || j.jenis === aktif);
    return BANDING[urut] ? hasil.sort(BANDING[urut]) : hasil;
  }, [daftar, aktif, urut]);

  // Kesempatan mengurungkan hilang sendiri setelah 6 detik.
  useEffect(() => {
    if (!dihapus) return;
    const t = setTimeout(() => setDihapus(null), 6000);
    return () => clearTimeout(t);
  }, [dihapus]);

  const hapus = (j: JudulKartu) => {
    const posisi = daftar!.findIndex((x) => kunci(x) === kunci(j));
    if (ubahDaftar(j)) setDihapus({ judul: j, posisi });
  };

  const sampul = daftar?.find((j) => j.backdrop)?.backdrop;

  return (
    <div className="pb-10">
      <header className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden px-(--tepi) pt-10 pb-6 md:min-h-72">
        <div aria-hidden className="absolute inset-0 -z-10">
          {sampul && <Image src={gambarTmdb(sampul, "w1280")} alt="" fill sizes="100vw" loading="eager" className="object-cover opacity-45" />}
          <div className="absolute inset-0 bg-gradient-to-t from-latar via-latar/60 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(129_22_224/0.35),transparent_60%)]" />
        </div>
        <p className="flex items-center gap-2 text-sm font-semibold text-aksen">
          <Bookmark aria-hidden size={16} className="fill-current" /> Koleksi Anda
        </p>
        <h1 className="text-hero">My List</h1>
        <p className="mt-2 text-sm text-teks-2">
          {jumlah.semua > 0 && `${jumlah.semua} judul · ${jumlah.film} film · ${jumlah.serial} serial · `}
          Hanya tersimpan di perangkat dan browser ini.
        </p>
      </header>

      <div className="px-(--tepi)">
        {daftar === null ? (
          <div role="status" aria-label="Memuat" className="grid grid-cols-3 max-[359px]:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-(--jarak-kartu) pt-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-2/3 animate-pulse rounded-kartu bg-tint" />
            ))}
          </div>
        ) : !daftar.length ? (
          <Kosong />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teks/10 pb-4">
              <div role="group" aria-label="Saring My List" className="flex gap-1">
                {(
                  [
                    ["semua", "Semua"],
                    ["film", "Film"],
                    ["serial", "Serial"],
                  ] as const
                ).map(([nilai, label]) => (
                  <button
                    key={nilai}
                    type="button"
                    aria-pressed={aktif === nilai}
                    disabled={!jumlah[nilai]}
                    onClick={() => setSaring(nilai)}
                    className={`flex cursor-pointer items-center gap-2 rounded-kartu px-3 py-2.5 text-aksi disabled:cursor-default disabled:opacity-40 ${aktif === nilai ? "bg-aktif" : "text-teks-2 enabled:hover:bg-tombol enabled:hover:text-teks"}`}
                  >
                    {label}
                    <span className="rounded-full bg-latar/40 px-2 text-xs">{jumlah[nilai]}</span>
                  </button>
                ))}
              </div>
              <Pilihan label="Urutkan" nilai={urut} opsi={URUTAN} onUbah={setUrut} />
            </div>
            <Kisi daftar={tampil} onHapus={hapus} />
          </>
        )}
      </div>

      {dihapus && (
        <div role="status" className="fixed inset-x-4 bottom-22 z-50 mx-auto flex max-w-md items-center gap-3 rounded-kartu border border-teks/10 bg-tint p-2 pl-4 shadow-2xl md:bottom-6">
          <p className="min-w-0 flex-1 truncate text-sm">{dihapus.judul.judul} dihapus</p>
          <button
            type="button"
            onClick={() => {
              sisipkanDaftar(dihapus.judul, dihapus.posisi);
              setDihapus(null);
            }}
            className="flex cursor-pointer items-center gap-2 rounded-kartu px-3 py-2 text-aksi text-aksen hover:bg-tombol"
          >
            <Undo2 aria-hidden size={18} /> Urungkan
          </button>
        </div>
      )}
    </div>
  );
}

function Kisi({ daftar, onHapus }: { daftar: JudulKartu[]; onHapus: (j: JudulKartu) => void }) {
  const wadah = useRef<HTMLUListElement>(null);
  useMuncul(wadah);
  const tampil = useSaring(wadah, daftar, kunci);

  return (
    <ul ref={wadah} className="grid grid-cols-3 max-[359px]:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-(--jarak-kartu) gap-y-6 pt-6">
      {tampil.map((j) => (
        <li key={kunci(j)} data-flip-id={kunci(j)} className="min-w-0">
          <Kartu judul={j} polos />
          <div className="mt-2 flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{j.judul}</p>
              <p className="truncate text-xs text-teks-2">
                {[j.tanggalRilis?.slice(0, 4), j.jenis === "film" ? "Film" : "Serial", j.jumlahSuara > 0 && `★ ${j.rating.toFixed(1)}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onHapus(j)}
              aria-label={`Hapus ${j.judul} dari My List`}
              title="Hapus dari My List"
              className="grid size-9 shrink-0 cursor-pointer place-content-center rounded-kartu text-teks-2 hover:bg-tombol hover:text-teks"
            >
              <X aria-hidden size={18} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Kosong() {
  const tautan = "flex items-center gap-2 rounded-kartu px-5 py-3 text-aksi";
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-4 py-16 text-center">
      <span className="grid size-24 place-content-center rounded-full bg-aktif/20 ring-1 ring-aktif/50">
        <Bookmark aria-hidden size={40} strokeWidth={1.5} className="text-aksen" />
      </span>
      <h2 className="text-rak">My List masih kosong</h2>
      <p className="text-teks-2">Tekan tombol + pada halaman judul untuk menyimpannya di sini dan menontonnya nanti.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/film" className={`${tautan} bg-aksen text-latar hover:bg-aksen/85`}>
          <Clapperboard aria-hidden size={20} /> Jelajahi film
        </Link>
        <Link href="/serial" className={`${tautan} bg-tombol hover:bg-aktif`}>
          <Tv aria-hidden size={20} /> Jelajahi serial
        </Link>
      </div>
    </div>
  );
}
