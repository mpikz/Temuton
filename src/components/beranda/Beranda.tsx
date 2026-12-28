"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Flip, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA, segarkanScrollTrigger } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Jenis, Judul, Layanan, PerJenis } from "@/lib/tmdb/types";
import { Kartu } from "./Kartu";
import { Rak } from "./Rak";
import { RakAkordeon } from "./RakAkordeon";

export type DataRak = {
  top10: PerJenis;
  layanan: Layanan[];
  berizin: Judul[];
  trending: { film: Judul[]; serial: Judul[] };
  filmIndonesia: Judul[];
  anime: Judul[];
  kdrama: Judul[];
  kmovie: Judul[];
  jdrama: Judul[];
  cdrama: Judul[];
  pinoyMovie: Judul[];
};

const TAB = [
  ["semua", "Semua"],
  ["film", "Film"],
  ["serial", "Serial"],
] as const;

type Tab = (typeof TAB)[number][0];

/** Warna cahaya khas tiap layanan saat disentuh kursor. */
function warnaLayanan(nama: string): string {
  const n = nama.toLowerCase();
  if (n.includes("netflix")) return "#e50914";
  if (n.includes("disney")) return "#0063e5";
  if (n.includes("prime") || n.includes("amazon")) return "#00a8e1";
  if (n.includes("vidio")) return "#ed1c24";
  if (n.includes("hbo") || n.includes("max")) return "#7b2cbf";
  if (n.includes("viu")) return "#f5b800";
  if (n.includes("apple")) return "#d4d4d8";
  if (n.includes("catchplay")) return "#ff6b00";
  if (n.includes("crunchyroll")) return "#f47521";
  if (n.includes("iflix")) return "#e11d48";
  if (n.includes("klikfilm")) return "#22c55e";
  if (n.includes("mubi")) return "#0ea5e9";
  if (n.includes("plex")) return "#e5a00d";
  if (n.includes("tencent") || n.includes("wetv")) return "#ff7a00";
  if (n.includes("iqiyi")) return "#00be06";
  if (n.includes("vision")) return "#0095ff";
  if (n.includes("justwatch")) return "#fbc500";
  return "#8116e0";
}

export function Beranda({ data }: { data: DataRak }) {
  const scope = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>("semua");
  const [jenisTrending, setJenisTrending] = useState<Jenis>("film");
  // Tombol berubah seketika; isi rak baru diganti setelah kartu lama selesai keluar.
  const [isi, setIsi] = useState({ tab, trending: jenisTrending });
  const posisiLatar = useRef<Flip.FlipState | null>(null);
  const pemicu = useRef<ScrollTrigger[]>([]);

  // Kartu muncul saat masuk layar, sekali saja.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ gerak: MEDIA.gerak, reduksi: MEDIA.reduksi }, (konteks) => {
        const reduksi = konteks.conditions!.reduksi;
        const kartu = gsap.utils.toArray<HTMLElement>("[data-kartu]", scope.current);
        if (!kartu.length) return;
        gsap.set(kartu, { opacity: 0, y: reduksi ? 0 : 32 });
        pemicu.current = ScrollTrigger.batch(kartu, {
          start: "top bottom",
          once: true,
          onEnter: (masuk) =>
            gsap.to(masuk, {
              opacity: 1,
              y: 0,
              duration: reduksi ? DURASI.cepat : 0.6,
              stagger: reduksi ? 0 : 0.05,
              overwrite: true,
            }),
        });
        segarkanScrollTrigger();
      });
    },
    { scope },
  );

  // Tahap 1: latar tab bergeser, kartu lama mengecil.
  const { contextSafe } = useGSAP({ scope });
  useGSAP(
    () => {
      const gantiTab = isi.tab !== tab;
      if (!gantiTab && isi.trending === jenisTrending) {
        // Kembali ke pilihan semula sebelum sempat berganti.
        gsap.to("[data-kartu]", { opacity: 1, scale: 1, duration: DURASI.cepat, overwrite: true });
        return;
      }
      pemicu.current.forEach((p) => p.kill());
      const reduksi = window.matchMedia(MEDIA.reduksi).matches;
      if (posisiLatar.current && !reduksi) {
        Flip.from(posisiLatar.current, {
          targets: scope.current!.querySelector('[data-flip-id="latar-tab"]'),
          duration: DURASI.sedang,
          ease: "power3.out",
        });
      }
      posisiLatar.current = null;
      const ganti = contextSafe(() => setIsi({ tab, trending: jenisTrending }));
      const kartu = gsap.utils.toArray<HTMLElement>(gantiTab ? "[data-kartu]" : "[data-trending] [data-kartu]", scope.current);
      if (reduksi || !kartu.length) ganti();
      else gsap.to(kartu, { opacity: 0, scale: 0.6, duration: 0.25, ease: "power2.in", overwrite: true, onComplete: ganti });
    },
    { scope, dependencies: [tab, jenisTrending] },
  );

  // Tahap 2: isi baru muncul bergantian.
  const isiSebelumnya = useRef(isi);
  useGSAP(
    () => {
      const lama = isiSebelumnya.current;
      if (lama === isi) return;
      isiSebelumnya.current = isi;
      const gantiTab = lama.tab !== isi.tab;
      const rak = gsap.utils.toArray<HTMLElement>(gantiTab ? "ul" : "[data-trending] ul", scope.current);
      rak.forEach((ul) => {
        gsap.killTweensOf(ul);
        ul.scrollLeft = 0;
      });
      const kartu = rak.flatMap((ul) => Array.from(ul.children));
      gsap.set("[data-kartu]", { clearProps: "opacity,transform" });
      if (window.matchMedia(MEDIA.reduksi).matches) {
        gsap.fromTo(kartu, { opacity: 0 }, { opacity: 1, duration: DURASI.cepat });
      } else {
        // Urutan muncul dihitung per rak, supaya rak bawah tidak menunggu lama.
        rak.forEach((ul, i) =>
          gsap.fromTo(
            ul.children,
            { opacity: 0, scale: 0.6, y: 32 },
            { opacity: 1, scale: 1, y: 0, duration: 0.5, delay: i * 0.06, stagger: { amount: 0.3 } },
          ),
        );
      }
      segarkanScrollTrigger();
    },
    { scope, dependencies: [isi] },
  );

  const pilihTab = (baru: Tab) => {
    if (baru === tab) return;
    posisiLatar.current = Flip.getState(scope.current!.querySelector('[data-flip-id="latar-tab"]'));
    setTab(baru);
  };

  const saring = (daftar: Judul[]) => (isi.tab === "semua" ? daftar : daftar.filter((j) => j.jenis === isi.tab));
  const trendingJenis = isi.tab === "semua" ? isi.trending : isi.tab;

  const lihatSemua = (href: string, label: string) => (
    <Link href={href} aria-label={`Lihat semua ${label}`} className="rounded-kartu px-2 py-1 text-sm text-teks-2 hover:text-aksen">
      Lihat semua
    </Link>
  );

  const rakJudul = (judul: string, daftar: Judul[], opsi?: { kepala?: React.ReactNode; ujung?: string }) =>
    daftar.length > 0 && (
      <Rak judul={judul} kepala={opsi?.kepala}>
        {daftar.map((j) => (
          <li key={`${j.jenis}-${j.id}`} data-kartu className="w-(--lebar-poster) shrink-0 snap-start">
            <Kartu judul={j} />
          </li>
        ))}
        {opsi?.ujung && (
          <li data-kartu className="w-(--lebar-poster) shrink-0 snap-start">
            <Link href={opsi.ujung} className="grid aspect-2/3 place-content-center rounded-kartu border border-teks/10 bg-tint text-aksi hover:bg-aktif">
              Berikutnya →
            </Link>
          </li>
        )}
      </Rak>
    );

  return (
    <div ref={scope}>
      <div className="relative z-10 flex justify-center px-2 py-4 md:-mt-16 md:h-16 md:items-center md:py-0 lg:-mt-20 lg:h-20">
        <div role="group" aria-label="Saring katalog" className="flex gap-1">
          {TAB.map(([nilai, label]) => (
            <button
              key={nilai}
              type="button"
              aria-pressed={tab === nilai}
              onClick={() => pilihTab(nilai)}
              className={`relative isolate cursor-pointer rounded-kartu px-3 py-2.5 text-aksi md:px-4 ${tab === nilai ? "" : "text-teks-2 hover:text-teks"}`}
            >
              {tab === nilai && <span data-flip-id="latar-tab" aria-hidden className="absolute inset-0 -z-10 rounded-kartu bg-aktif" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 space-y-6 pb-12">
        {data.top10[isi.tab].length > 0 && <RakAkordeon judul="Top 10" daftar={data.top10[isi.tab]} />}

        {data.layanan.length > 0 && (
          <Rak judul="Pilih layanan">
            {data.layanan.map((l) => {
              const warna = warnaLayanan(l.nama);
              return (
                <li key={l.id} data-kartu className="shrink-0 snap-start py-1">
                  <Link
                    href={`/jelajah?layanan=${l.id}`}
                    aria-label={l.nama}
                    title={l.nama}
                    style={{ ["--glow" as string]: warna }}
                    className="group relative flex w-24 flex-col items-center gap-2.5 rounded-2xl py-1.5 transition-transform duration-300 ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5 md:w-28"
                  >
                    <span
                      aria-hidden
                      style={{ background: warna }}
                      className="pointer-events-none absolute inset-x-2 bottom-5 h-11 rounded-full opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-85 group-focus-visible:opacity-85"
                    />
                    <span className="relative z-10 block size-20 overflow-hidden rounded-2xl ring-1 ring-white/15 transition-all duration-300 ease-out group-hover:scale-105 group-hover:ring-white/60 group-hover:shadow-[0_14px_30px_-6px_var(--glow)] group-focus-visible:scale-105 group-focus-visible:ring-white/60 md:size-24">
                      <Image src={gambarTmdb(l.logo!, "w185")} alt="" width={96} height={96} className="size-full object-cover" />
                    </span>
                    <span className="relative z-10 max-w-full truncate text-xs font-semibold text-teks-2 transition-all duration-300 group-hover:text-white group-hover:drop-shadow-[0_0_8px_var(--glow)] group-focus-visible:text-white md:text-sm">
                      {l.nama}
                    </span>
                  </Link>
                </li>
              );
            })}
          </Rak>
        )}

        {rakJudul("Bisa ditonton di sini", saring(data.berizin))}

        <div data-trending>
          {rakJudul("Trending", data.trending[trendingJenis], {
            kepala: isi.tab === "semua" && (
              <div role="group" aria-label="Jenis trending" className="flex gap-1">
                {(["film", "serial"] as const).map((jenis) => (
                  <button
                    key={jenis}
                    type="button"
                    aria-pressed={jenisTrending === jenis}
                    onClick={() => setJenisTrending(jenis)}
                    className={`cursor-pointer rounded-kartu px-3 py-1.5 text-aksi ${jenisTrending === jenis ? "bg-aktif" : "text-teks-2 hover:text-teks"}`}
                  >
                    {jenis === "film" ? "Film" : "Serial"}
                  </button>
                ))}
              </div>
            ),
          })}
        </div>

        {rakJudul("Film Indonesia", saring(data.filmIndonesia), {
          kepala: lihatSemua("/jelajah?jenis=film&negara=ID", "Film Indonesia"),
        })}
        {rakJudul("Anime", saring(data.anime), {
          kepala: lihatSemua("/jelajah?jenis=serial&genre=16&negara=JP", "Anime"),
        })}
        {rakJudul("K-Drama", saring(data.kdrama), {
          kepala: lihatSemua("/jelajah?jenis=serial&negara=KR&genre=18", "K-Drama"),
        })}
        {rakJudul("K-Movie", saring(data.kmovie), {
          kepala: lihatSemua("/jelajah?jenis=film&negara=KR", "K-Movie"),
        })}
        {rakJudul("J-Drama", saring(data.jdrama), {
          kepala: lihatSemua("/jelajah?jenis=serial&negara=JP&genre=18", "J-Drama"),
        })}
        {rakJudul("C-Drama", saring(data.cdrama), {
          kepala: lihatSemua("/jelajah?jenis=serial&negara=CN&genre=18", "C-Drama"),
        })}
        {rakJudul("Pinoy Movie", saring(data.pinoyMovie), {
          kepala: lihatSemua("/jelajah?jenis=film&negara=PH", "Pinoy Movie"),
        })}
      </div>
    </div>
  );
}
