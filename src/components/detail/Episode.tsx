"use client";

import { ArrowDownUp, LayoutList, Play, Rows3 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Pilihan } from "@/components/Pilihan";
import { Flip, gsap, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";
import { formatDurasi, formatTanggal } from "@/lib/tanggal";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Episode, Musim } from "@/lib/tmdb/types";

type Props = { idSerial: number; musim: Musim[]; awal: Episode[] | null; backdrop?: string | null };

export function DaftarEpisode({ idSerial, musim, awal, backdrop }: Props) {
  const scope = useRef<HTMLElement>(null);
  const [nomor, setNomor] = useState(musim[0].nomor);
  const [episode, setEpisode] = useState<Episode[] | null>(awal);
  const [keadaan, setKeadaan] = useState<"siap" | "memuat" | "gagal">(awal ? "siap" : "gagal");
  const [kueri, setKueri] = useState("");
  const [terbalik, setTerbalik] = useState(false);
  const [ringkas, setRingkas] = useState(false);
  const posisi = useRef<Flip.FlipState | null>(null);
  const permintaan = useRef(0);

  const muat = async (baru: number) => {
    setNomor(baru);
    setKeadaan("memuat");
    const ke = ++permintaan.current;
    try {
      const res = await fetch(`/api/episode/${idSerial}/${baru}`);
      if (!res.ok) throw new Error();
      const data: Episode[] = await res.json();
      // Jawaban lama diabaikan bila musim sudah diganti lagi.
      if (ke !== permintaan.current) return;
      setEpisode(data);
      setKeadaan("siap");
    } catch {
      if (ke === permintaan.current) setKeadaan("gagal");
    }
  };

  const rekam = () => {
    if (!window.matchMedia(MEDIA.reduksi).matches) {
      posisi.current = Flip.getState(gsap.utils.toArray("[data-episode]", scope.current));
    }
  };

  useGSAP(
    () => {
      if (posisi.current) {
        Flip.from(posisi.current, {
          targets: gsap.utils.toArray<HTMLElement>("[data-episode]", scope.current),
          duration: 0.4,
          ease: "power3.out",
          scale: true,
        });
        posisi.current = null;
      }
      segarkanScrollTrigger();
    },
    { scope, dependencies: [terbalik, ringkas, episode] },
  );

  const q = kueri.trim().toLowerCase();
  const tampil = (keadaan === "siap" && episode ? episode : []).filter(
    (e) => !q || `${e.nomor} ${e.nama} ${e.sinopsis}`.toLowerCase().includes(q),
  );
  if (terbalik) tampil.reverse();
  const kontrol = "min-h-11 rounded-kartu bg-tombol px-3 text-sm";

  return (
    <section ref={scope} aria-label="Episode" className="space-y-4 px-(--tepi)">
      <h2 className="text-rak">Episode</h2>
      <div className="flex flex-wrap items-center gap-2">
        <Pilihan
          label="Musim"
          nilai={String(nomor)}
          opsi={musim.map((m) => [String(m.nomor), `${m.nama} (${m.jumlahEpisode} episode)`] as const)}
          onUbah={(v) => muat(Number(v))}
        />
        <input type="search" value={kueri} onChange={(e) => setKueri(e.target.value)} placeholder="Cari episode" aria-label="Cari episode" className={`${kontrol} w-full placeholder:text-teks-2 md:w-64`} />
        <button
          type="button"
          aria-pressed={terbalik}
          onClick={() => {
            rekam();
            setTerbalik((v) => !v);
          }}
          className={`${kontrol} flex cursor-pointer items-center gap-2 hover:bg-aktif aria-pressed:bg-aktif`}
        >
          <ArrowDownUp aria-hidden size={18} />
          Balik urutan
        </button>
        <button
          type="button"
          aria-pressed={ringkas}
          onClick={() => {
            rekam();
            setRingkas((v) => !v);
          }}
          className={`${kontrol} flex cursor-pointer items-center gap-2 hover:bg-aktif aria-pressed:bg-aktif`}
        >
          {ringkas ? <Rows3 aria-hidden size={18} /> : <LayoutList aria-hidden size={18} />}
          Tampilan ringkas
        </button>
      </div>

      {keadaan === "memuat" && <p role="status" className="text-teks-2">Memuat episode…</p>}
      {keadaan === "gagal" && (
        <p role="alert" className="text-teks-2">
          Episode gagal dimuat.{" "}
          <button type="button" onClick={() => muat(nomor)} className="cursor-pointer underline">
            Coba lagi
          </button>
        </p>
      )}
      {keadaan === "siap" && tampil.length === 0 && (
        <p role="status" className="text-teks-2">{q ? "Tidak ada episode yang cocok." : "Belum ada episode."}</p>
      )}

      <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {tampil.map((e) => (
          <li key={`${nomor}-${e.nomor}`} data-episode data-flip-id={`${nomor}-${e.nomor}`}>
            <Link
              href={`/tonton/serial-${idSerial}-${nomor}-${e.nomor}`}
              className="group flex h-full gap-4 rounded-kartu bg-tint p-3 transition-colors hover:bg-tombol"
            >
              {!ringkas && (
                <div className="relative aspect-video w-28 shrink-0 self-start overflow-hidden rounded-kartu bg-tombol md:w-48">
                  {(e.gambar || backdrop) && (
                    <Image
                      src={gambarTmdb((e.gambar || backdrop)!, "w300")}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 192px, 112px"
                      className={`object-cover ${e.gambar ? "" : "opacity-75"}`}
                    />
                  )}
                  <span
                    aria-hidden
                    className="absolute inset-0 grid place-content-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Play size={28} className="fill-white text-white" />
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-aksi group-hover:text-aksen">
                  {e.nomor}. {e.nama}
                </h3>
                {!ringkas && (
                  <>
                    <p className="text-sm text-teks-2">
                      {[e.tanggalTayang && formatTanggal(e.tanggalTayang), e.durasi && formatDurasi(e.durasi)].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-teks-2">{e.sinopsis}</p>
                  </>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
