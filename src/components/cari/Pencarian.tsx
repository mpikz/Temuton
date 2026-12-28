"use client";

import { Search, User, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { useMiring } from "@/lib/gsap/interaksi";
import { DURASI, MEDIA } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Judul } from "@/lib/tmdb/types";

type Hasil = { film: Judul[]; serial: Judul[]; pemeran: { id: number; nama: string; foto: string | null }[] };
type Butir = { href: string; nama: string; info: string; gambar: string | null; orang?: boolean };
type Keadaan = { q: string; hasil?: Hasil; gagal?: boolean };
type Props = { awal: string; trending: Judul[]; genre: { id: number; nama: string }[] };

const judul = (j: Judul): Butir => ({
  href: `/${j.jenis}/${j.id}`,
  nama: j.judul,
  info: [j.tanggalRilis?.slice(0, 4), j.jenis === "film" ? "Film" : "Serial"].filter(Boolean).join(" · "),
  gambar: j.poster,
});

const KISI = "grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] md:gap-5";

/** Poster atau foto pemeran, miring mengikuti kursor. */
function KartuPoster({ butir: b, id, dipilih, opsi }: { butir: Butir; id?: string; dipilih?: boolean; opsi?: boolean }) {
  const { ref, sorot, gerak } = useMiring<HTMLAnchorElement>();
  return (
    <Link
      id={id}
      href={b.href}
      role={opsi ? "option" : undefined}
      aria-selected={opsi ? dipilih : undefined}
      className="group block rounded-xl text-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && sorot(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && sorot(false)}
      onPointerMove={gerak}
      onFocus={() => sorot(true)}
      onBlur={() => sorot(false)}
    >
      <span
        ref={ref}
        className={`relative grid w-full place-content-center overflow-hidden bg-tint group-aria-selected:outline-3 group-aria-selected:outline-aksen ${b.orang ? "aspect-square rounded-full" : "aspect-2/3 rounded-xl"}`}
      >
        {b.gambar ? (
          <Image data-gambar src={gambarTmdb(b.gambar, "w500")} alt="" fill sizes="(min-width: 768px) 190px, 150px" className="object-cover" />
        ) : (
          <User aria-hidden size={32} className="text-teks-2" />
        )}
        <span data-kilau aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(254_255_252/0.22),transparent_55%)] opacity-0" />
      </span>
      <span className="mt-2 block truncate text-sm font-semibold group-hover:text-aksen group-aria-selected:text-aksen">{b.nama}</span>
      <span className="block text-xs text-teks-2">{b.info}</span>
    </Link>
  );
}

export function Pencarian({ awal, trending, genre }: Props) {
  const router = useRouter();
  const scope = useRef<HTMLDivElement>(null);
  const masukan = useRef<HTMLInputElement>(null);
  const [teks, setTeks] = useState(awal);
  const [keadaan, setKeadaan] = useState<Keadaan>({ q: "" });
  const [sorot, setSorot] = useState(-1);
  const [ulang, setUlang] = useState(0);
  const [saring, setSaring] = useState("Semua");
  const [pilihan, setPilihan] = useState<number | null>(null);
  const [isiGenre, setIsiGenre] = useState<{ id: number; hasil?: Judul[] } | null>(null);
  const q = teks.trim();

  // Tombol genre menyaring di halaman ini, tanpa pindah halaman.
  useEffect(() => {
    if (pilihan === null) return;
    const batal = new AbortController();
    fetch(`/api/genre?id=${pilihan}`, { signal: batal.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((hasil: Judul[]) => setIsiGenre({ id: pilihan, hasil: hasil.filter((j) => j.poster) }))
      .catch(() => !batal.signal.aborted && setIsiGenre({ id: pilihan }));
    return () => batal.abort();
  }, [pilihan]);

  // Saran otomatis dengan debounce 300 ms.
  useEffect(() => {
    if (q.length < 2) return;
    const batal = new AbortController();
    const tunda = setTimeout(async () => {
      window.history.replaceState(null, "", `?q=${encodeURIComponent(q)}`);
      try {
        const res = await fetch(`/api/cari?q=${encodeURIComponent(q)}`, { signal: batal.signal });
        if (!res.ok) throw new Error();
        setKeadaan({ q, hasil: await res.json() });
      } catch {
        if (!batal.signal.aborted) setKeadaan({ q, gagal: true });
      }
      setSorot(-1);
      setSaring("Semua");
    }, 300);
    return () => {
      clearTimeout(tunda);
      batal.abort();
    };
  }, [q, ulang]);

  const mencari = q.length >= 2 && keadaan.q !== q;
  const h = q.length >= 2 && !mencari ? keadaan.hasil : undefined;
  const semua: [string, Butir[]][] = h
    ? (
        [
          ["Film", h.film.map(judul)],
          ["Serial", h.serial.map(judul)],
          ["Pemeran", h.pemeran.map((p) => ({ href: `/pemeran/${p.id}`, nama: p.nama, info: "Pemeran", gambar: p.foto, orang: true }))],
        ] as [string, Butir[]][]
      ).filter(([, d]) => d.length)
    : [];
  const kelompok = semua.filter(([nama]) => saring === "Semua" || nama === saring);
  const rata = kelompok.flatMap(([, d]) => d);
  const namaGenre = genre.find((g) => g.id === pilihan)?.nama;
  const dimuat = pilihan === null || isiGenre?.id === pilihan;
  const poster = pilihan === null ? trending : dimuat ? (isiGenre?.hasil ?? []) : [];
  const layar = q.length < 2 ? (dimuat ? `awal|${pilihan}` : "muat") : mencari ? "muat" : `${keadaan.q}|${saring}`;

  // Kotak cari masuk sekali.
  useGSAP(
    () => {
      if (window.matchMedia(MEDIA.reduksi).matches) return;
      gsap.from("[data-kepala]", { opacity: 0, y: 32, duration: 0.6, stagger: 0.1 });
    },
    { scope },
  );

  // Setiap pergantian isi (awal, hasil, saringan) muncul bergantian.
  useGSAP(
    () => {
      if (layar === "muat") return;
      const butir = gsap.utils.toArray<HTMLElement>("[data-muncul]", scope.current);
      if (!butir.length) return;
      if (window.matchMedia(MEDIA.reduksi).matches) {
        gsap.fromTo(butir, { opacity: 0 }, { opacity: 1, duration: DURASI.cepat });
        return;
      }
      gsap.fromTo(
        butir,
        { opacity: 0, y: 40, scale: 0.85 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: { amount: 0.5 }, clearProps: "transform" },
      );
    },
    { scope, dependencies: [layar] },
  );

  const tombol = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setTeks("");
    if (!rata.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const arah = e.key === "ArrowDown" ? 1 : -1;
      const baru = sorot < 0 && arah < 0 ? rata.length - 1 : (sorot + arah + rata.length) % rata.length;
      setSorot(baru);
      document.getElementById(`saran-${baru}`)?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && rata[sorot]) router.push(rata[sorot].href);
  };

  const pil = "min-h-10 cursor-pointer rounded-full px-4 text-sm font-semibold";

  return (
    <div ref={scope} className="space-y-8">
      <div className="mx-auto max-w-3xl space-y-4 text-center max-md:pt-10">
        <h1 data-kepala className="text-hero">
          Mau nonton <span className="text-aksen">apa?</span>
        </h1>
        <div
          data-kepala
          className="flex items-center gap-3 rounded-full border border-teks/15 bg-tint pr-3 pl-5 text-left focus-within:border-aktif focus-within:shadow-[0_0_40px_-6px] focus-within:shadow-aktif"
        >
          <Search aria-hidden size={24} className="shrink-0 text-aksen" />
          <input
            ref={masukan}
            type="text"
            inputMode="search"
            role="combobox"
            aria-label="Cari film, serial, atau pemeran"
            aria-expanded={rata.length > 0}
            aria-controls="saran"
            aria-autocomplete="list"
            aria-activedescendant={sorot >= 0 ? `saran-${sorot}` : undefined}
            autoFocus
            maxLength={100}
            value={teks}
            onChange={(e) => {
              setTeks(e.target.value);
              setSorot(-1);
            }}
            onKeyDown={tombol}
            placeholder="Film, serial, atau pemeran"
            className="min-h-16 w-full min-w-0 bg-transparent text-deskripsi outline-none placeholder:text-teks-2"
          />
          {teks && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setTeks("");
                window.history.replaceState(null, "", window.location.pathname);
                masukan.current!.focus();
              }}
              className="grid size-10 shrink-0 cursor-pointer place-content-center rounded-full bg-tombol hover:bg-aktif"
            >
              <X aria-hidden size={18} />
            </button>
          )}
        </div>
      </div>

      <div aria-live="polite" className="text-center text-teks-2 empty:hidden">
        {keadaan.gagal && !mencari && q.length >= 2 ? (
          <p>
            Pencarian gagal.{" "}
            <button
              type="button"
              onClick={() => {
                setKeadaan({ q: "" });
                setUlang((n) => n + 1);
              }}
              className="cursor-pointer underline"
            >
              Coba lagi
            </button>
          </p>
        ) : mencari ? (
          <p className="sr-only">Mencari…</p>
        ) : h && !semua.length ? (
          <p data-muncul>Tidak ada hasil untuk “{q}”.</p>
        ) : h ? (
          <p className="sr-only">{rata.length} hasil. Gunakan panah atas dan bawah untuk memilih.</p>
        ) : null}
      </div>

      {mencari && (
        <div aria-hidden className={KISI}>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-2/3 animate-pulse rounded-xl bg-tint" />
          ))}
        </div>
      )}

      {semua.length > 1 && (
        <div role="group" aria-label="Saring hasil" className="flex flex-wrap justify-center gap-2">
          {[["Semua", semua.reduce((n, [, d]) => n + d.length, 0)] as const, ...semua.map(([n, d]) => [n, d.length] as const)].map(([nama, jumlah]) => (
            <button
              key={nama}
              type="button"
              aria-pressed={saring === nama}
              onClick={() => {
                setSaring(nama);
                setSorot(-1);
              }}
              className={`${pil} ${saring === nama ? "bg-aktif text-teks" : "bg-tombol text-teks-2 hover:text-teks"}`}
            >
              {nama} <span className="opacity-70">{jumlah}</span>
            </button>
          ))}
        </div>
      )}

      <div id="saran" role="listbox" aria-label="Hasil pencarian" className="space-y-8 empty:hidden">
        {kelompok.map(([nama, daftar]) => (
          <div key={`${keadaan.q}-${nama}`} role="group" aria-label={nama}>
            <p aria-hidden data-muncul className="mb-3 text-rak">
              {nama}
            </p>
            <div className={KISI}>
              {daftar.map((b) => {
                const i = rata.indexOf(b);
                return (
                  <div key={b.href} data-muncul>
                    <KartuPoster butir={b} id={`saran-${i}`} dipilih={i === sorot} opsi />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {q.length < 2 && (
        <>
          {genre.length > 0 && (
            <div data-kepala role="group" aria-label="Saring genre" className="flex flex-wrap justify-center gap-2">
              {genre.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={pilihan === g.id}
                  onClick={() => setPilihan(pilihan === g.id ? null : g.id)}
                  className={`${pil} ${pilihan === g.id ? "bg-aktif text-teks" : "bg-tombol hover:bg-aktif"}`}
                >
                  {g.nama}
                </button>
              ))}
            </div>
          )}
          {!dimuat ? (
            <div aria-hidden className={KISI}>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-2/3 animate-pulse rounded-xl bg-tint" />
              ))}
            </div>
          ) : poster.length > 0 ? (
            <section key={pilihan ?? "trending"} aria-labelledby="judul-poster" className="space-y-3">
              <div data-muncul className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="judul-poster" className="text-rak">
                  {pilihan === null ? "Sedang trending" : `Film ${namaGenre}`}
                </h2>
                {pilihan !== null && (
                  <Link href={`/jelajah?jenis=film&genre=${pilihan}`} className="text-aksi text-aksen hover:underline">
                    Lihat semua
                  </Link>
                )}
              </div>
              <ul className={KISI}>
                {poster.map((j) => (
                  <li key={`${j.jenis}-${j.id}`} data-muncul>
                    <KartuPoster butir={judul(j)} />
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            pilihan !== null && (
              <p role="status" className="text-center text-teks-2">
                {isiGenre?.hasil ? "Belum ada judul di genre ini." : "Gagal memuat. Tekan genrenya sekali lagi."}
              </p>
            )
          )}
        </>
      )}
    </div>
  );
}
