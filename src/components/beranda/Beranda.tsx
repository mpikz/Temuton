"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useRef, useState } from "react";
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
  filmIndonesia: Judul[];
  anime: Judul[];
  kdrama: Judul[];
  trending: { film: Judul[]; serial: Judul[] };
  perLayanan: (PerJenis & { judul: string; tautan: string; lanjut: { film: boolean; serial: boolean } })[];
};

const TAB = [
  ["semua", "Semua"],
  ["film", "Film"],
  ["serial", "Serial"],
] as const;

type Tab = (typeof TAB)[number][0];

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
            {data.layanan.map((l) => (
              <li key={l.id} data-kartu className="shrink-0 snap-start">
                <Link href={`/jelajah?layanan=${l.id}`} aria-label={l.nama} title={l.nama} className="block rounded-xl">
                  <Image src={gambarTmdb(l.logo!, "w92")} alt="" width={64} height={64} className="rounded-xl ring-1 ring-teks/15" />
                </Link>
              </li>
            ))}
          </Rak>
        )}
        {rakJudul("Bisa ditonton di sini", saring(data.berizin))}
        {rakJudul("Film Indonesia", saring(data.filmIndonesia))}
        {rakJudul("Anime", saring(data.anime))}
        {rakJudul("K-Drama", saring(data.kdrama))}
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
        {data.perLayanan.map((g) => (
          <Fragment key={g.judul}>
            {rakJudul(g.judul, g[isi.tab], {
              ujung: g.lanjut[isi.tab === "serial" ? "serial" : "film"]
                ? `${g.tautan}${isi.tab === "serial" ? "&jenis=serial" : ""}&halaman=2`
                : undefined,
              kepala: isi.tab !== "serial" && (
                <Link href={g.tautan} aria-label={`Lihat semua ${g.judul}`} className="rounded-kartu px-2 py-1 text-sm text-teks-2 hover:text-aksen">
                  Lihat semua
                </Link>
              ),
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
