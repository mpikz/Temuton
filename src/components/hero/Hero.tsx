"use client";

import { Info, Pause, Play, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { DURASI, MEDIA } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Detail } from "@/lib/tmdb/types";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { TombolDaftar } from "@/components/aksi/TombolDaftar";
import { TombolUtama } from "@/components/aksi/TombolUtama";
import { Magnet } from "@/components/aksi/Magnet";
import { belumRilis, formatTanggal } from "@/lib/tanggal";
import type { Tombol } from "@/lib/tombol";
import { cairUntuk } from "./cair";
import { TrailerYoutube } from "./TrailerYoutube";

const LAMA_TAYANG = 8;

export type FilmHero = Detail & { tombol: Tombol };

export function Hero({ daftar }: { daftar: FilmHero[] }) {
  const [modal, setModal] = useState(false);
  const scope = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [dilihat, setDilihat] = useState<number[]>([0]);
  const [dijeda, setDijeda] = useState(false);
  const [suara, setSuara] = useState(false);
  const [tersembunyi, setTersembunyi] = useState(false);
  const [trailerTampil, setTrailerTampil] = useState(false);
  const reduksi = useMediaQuery(MEDIA.reduksi);

  const aktif = daftar[index];
  const berhenti = dijeda || suara || tersembunyi || modal;
  const pakaiTrailer = !reduksi && !!aktif.trailerYoutube;

  const pindah = (tujuan: number) => {
    if (tujuan === index) return;
    setIndex(tujuan);
    setSuara(false);
    setTrailerTampil(false);
    setDilihat((d) => (d.includes(tujuan) ? d : [...d, tujuan]));
  };

  useEffect(() => {
    const cek = () => setTersembunyi(document.hidden);
    cek();
    document.addEventListener("visibilitychange", cek);
    return () => document.removeEventListener("visibilitychange", cek);
  }, []);

  // Hero masuk (sekali).
  useGSAP(
    () => {
      const item = gsap.utils.toArray<HTMLElement>("[data-masuk]", scope.current);
      // Bila cadangan CSS sudah menampilkan teks, jangan disembunyikan lagi.
      const terlambat = !item[0] || getComputedStyle(item[0]).opacity !== "0";
      const mm = gsap.matchMedia();
      mm.add(MEDIA.gerak, () => {
        if (terlambat) return;
        gsap.set(item, { animation: "none", opacity: 0 });
        gsap
          .timeline()
          .fromTo('[data-latar="0"]', { opacity: 0.35, scale: 1.08 }, { opacity: 1, scale: 1, duration: DURASI.hero })
          .fromTo(item, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 0.15);
      });
    },
    { scope },
  );

  // Ganti film: teks lama keluar, backdrop mengalir seperti cairan, teks baru masuk.
  const sebelumnya = useRef(0);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const transisi = useRef<gsap.core.Timeline | null>(null);
  useGSAP(
    () => {
      if (sebelumnya.current === index) return;
      const asal = sebelumnya.current;
      sebelumnya.current = index;
      transisi.current?.kill();

      const q = gsap.utils.selector(scope);
      const lain = (atribut: string) => q(`[${atribut}]`).filter((el) => el.getAttribute(atribut) !== String(index));
      const teks = q(`[data-teks="${index}"]`);
      const item = q(`[data-teks="${index}"] [data-item]`);
      const geser = reduksi ? 0 : 24;

      gsap.set(q("[data-masuk]"), { animation: "none", opacity: 1, y: 0 });
      const layar = kanvas.current!;
      gsap.set(layar, { autoAlpha: 0 });
      const gambar = (i: number) => scope.current!.querySelector<HTMLImageElement>(`[data-latar="${i}"] img`);
      const [dari, ke] = [gambar(asal), gambar(index)];
      // Cairan butuh kedua gambar sudah termuat; bila belum (atau tanpa WebGL), pudar biasa.
      const termuat = (img: HTMLImageElement | null): img is HTMLImageElement => !!img?.complete && img.naturalWidth > 0;
      const cair = !reduksi && termuat(dari) && termuat(ke) ? cairUntuk(layar) : null;

      transisi.current = gsap.timeline().to(lain("data-teks"), { autoAlpha: 0, duration: reduksi ? 0.1 : 0.3 });
      if (cair) {
        const zoom = (i: number) => Number(gsap.getProperty(q(`[data-zoom="${i}"]`)[0], "scaleX"));
        const jalan = { maju: 0 };
        const lukis = () => cair.gambar(jalan.maju, zoom(asal), zoom(index));
        cair.siapkan(dari!, ke!);
        lukis();
        // Kanvas menutup backdrop, lalu gambar di bawahnya langsung ditukar.
        gsap.set(layar, { autoAlpha: 1 });
        gsap.set(lain("data-latar"), { opacity: 0 });
        gsap.set(q(`[data-latar="${index}"]`), { opacity: 1, scale: 1 });
        transisi.current
          .to(jalan, { maju: 1, duration: 1.4, ease: "power2.inOut", onUpdate: lukis }, 0)
          .set(layar, { autoAlpha: 0 }, 1.4);
      } else {
        transisi.current
          .to(lain("data-latar"), { opacity: 0, duration: reduksi ? DURASI.cepat : 0.8 }, 0.1)
          .to(q(`[data-latar="${index}"]`), { opacity: 1, scale: 1, duration: reduksi ? DURASI.cepat : 0.8 }, 0.1);
      }
      transisi.current
        .set(teks, { autoAlpha: 1 }, reduksi ? 0.1 : 0.5)
        .fromTo(
          item,
          { y: geser, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: reduksi ? DURASI.cepat : 0.5,
            stagger: reduksi ? 0 : 0.08,
            immediateRender: false,
          },
          "<",
        );
    },
    { scope, dependencies: [index] },
  );

  // Hitungan 8 detik: satu tween yang sekaligus mengisi indikator.
  const hitung = useRef<gsap.core.Tween | null>(null);
  const zoomRef = useRef<gsap.core.Tween | null>(null);
  const berikutnya = useRef(() => {});
  const berhentiRef = useRef(berhenti);
  useEffect(() => {
    berikutnya.current = () => pindah((index + 1) % daftar.length);
    berhentiRef.current = berhenti;
    hitung.current?.paused(berhenti);
    zoomRef.current?.paused(berhenti);
  });

  useGSAP(
    () => {
      const q = gsap.utils.selector(scope);
      gsap.set(q("[data-isi]"), { scaleX: 0 });
      const isi = q(`[data-isi="${index}"]`);
      if (reduksi || daftar.length < 2) {
        hitung.current = null;
        gsap.set(isi, { scaleX: 1 });
        return;
      }
      const tween = gsap.to(isi, {
        scaleX: 1,
        duration: LAMA_TAYANG,
        ease: "none",
        paused: berhentiRef.current,
        onComplete: () => berikutnya.current(),
      });
      hitung.current = tween;
      return () => void tween.kill();
    },
    { scope, dependencies: [index, reduksi], revertOnUpdate: true },
  );

  // Zoom sinematik pada backdrop, seirama hitungan. Terpisah agar skala lama bertahan selama crossfade.
  useGSAP(
    () => {
      const q = gsap.utils.selector(scope);
      zoomRef.current?.kill();
      zoomRef.current = null;
      if (reduksi) {
        gsap.set(q("[data-zoom]"), { scale: 1 });
        return;
      }
      zoomRef.current = gsap.fromTo(
        q(`[data-zoom="${index}"]`),
        { scale: 1 },
        { scale: 1.1, duration: LAMA_TAYANG, ease: "none", overwrite: true, paused: berhentiRef.current },
      );
    },
    { scope, dependencies: [index, reduksi] },
  );

  const tombolKontrol = "grid size-11 cursor-pointer place-content-center rounded-kartu bg-tombol hover:bg-aktif";

  return (
    <section
      ref={scope}
      aria-roledescription="karusel"
      aria-label="Film pilihan"
      className="relative isolate flex min-h-(--tinggi-hero) flex-col md:pb-16 lg:grid lg:grid-cols-[minmax(0,580px)_minmax(480px,1fr)] lg:items-center lg:gap-6 lg:px-(--tepi) lg:pt-6 lg:pb-20"
    >
      {/* Ponsel/tablet: visual di atas teks. Desktop: kolom kanan, backdrop selebar hero. */}
      <div className="relative aspect-video min-h-50 w-full lg:static lg:order-2 lg:aspect-auto lg:min-h-0">
        <div className="absolute inset-0 -z-10 overflow-hidden bg-tint lg:left-[calc(-1*var(--lebar-menu))]">
          {daftar.map((f, i) => (
            <div key={f.id} data-latar={i} className={`absolute inset-0 ${i === 0 ? "" : "opacity-0"}`}>
              {dilihat.concat((index + 1) % daftar.length).includes(i) && (
                <div data-zoom={i} className="absolute inset-0">
                <Image
                  src={gambarTmdb(f.backdrop!, "w1280")}
                  alt=""
                  fill
                  sizes="100vw"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  className="object-cover object-top"
                />
                </div>
              )}
            </div>
          ))}
          <canvas ref={kanvas} aria-hidden className="invisible absolute inset-0 size-full" />
          <div className="absolute -inset-px hidden bg-gradient-to-r from-latar via-latar/80 to-latar/10 lg:block" />
          <div className="absolute -inset-x-px -bottom-px h-1/2 bg-gradient-to-t from-latar to-transparent" />
        </div>

        <div className="absolute inset-0 lg:relative lg:inset-auto lg:aspect-video lg:min-h-[270px] lg:w-full lg:min-w-[480px]">
          {pakaiTrailer && (
            <TrailerYoutube
              key={aktif.id}
              videoId={aktif.trailerYoutube!}
              judul={aktif.judul}
              jalan={!dijeda && !tersembunyi && !modal}
              suara={suara}
              onTampil={(t) => {
                setTrailerTampil(t);
                if (!t) setSuara(false);
              }}
            />
          )}
        </div>
      </div>

      <div className="px-(--tepi) pt-4 md:pt-6 lg:order-1 lg:p-0">
        <div className="grid grid-cols-[minmax(0,1fr)]">
          {daftar.map((f, i) => {
            const masuk = i === 0 ? { "data-masuk": true } : {};
            return (
              <div
                key={f.id}
                data-teks={i}
                className={`col-start-1 row-start-1 flex flex-col items-start gap-3 self-end ${i === 0 ? "" : "invisible opacity-0"}`}
              >
                <p data-item {...masuk} className="text-aksi text-aksen">
                  #{i + 1} Trending minggu ini
                  {belumRilis(f.tanggalRilis) && ` · Segera ${formatTanggal(f.tanggalRilis!)}`}
                </p>
                <div data-item {...masuk} className="w-full">
                  {f.logo ? (
                    <h2 className="relative h-20 w-72 max-w-full md:h-28 md:w-112">
                      <Image
                        src={gambarTmdb(f.logo, "w500")}
                        alt={f.judul}
                        fill
                        sizes="(min-width: 768px) 448px, 288px"
                        className="object-contain object-left-bottom"
                      />
                    </h2>
                  ) : (
                    <h2 className="line-clamp-2 text-hero">{f.judul}</h2>
                  )}
                </div>
                <p data-item {...masuk} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-teks-2">
                  {f.usia && <span className="rounded bg-usia-latar px-2 py-0.5 text-usia">{f.usia}</span>}
                  <span>
                    {[f.tanggalRilis?.slice(0, 4), ...f.genre.slice(0, 3).map((g) => g.nama)].filter(Boolean).join(" · ")}
                  </span>
                </p>
                <p data-item {...masuk} className="line-clamp-2 text-deskripsi text-teks-2">
                  {f.sinopsis}
                </p>
                <div data-item {...masuk} className="flex w-full gap-3 md:w-auto">
                  <Magnet className="flex-1 md:flex-none">
                    <TombolUtama tombol={f.tombol} judul={f.judul} onBuka={setModal} />
                  </Magnet>
                  <TombolDaftar judul={f} />
                  <Link
                    href={`/film/${f.id}`}
                    aria-label={`Detail ${f.judul}`}
                    title="Detail"
                    className="grid size-12 shrink-0 place-content-center rounded-kartu bg-tombol hover:bg-aktif"
                  >
                    <Info aria-hidden size={22} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="flex gap-1.5">
            {daftar.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => pindah(i)}
                aria-label={`Tampilkan film ${i + 1}: ${f.judul}`}
                aria-current={i === index}
                className="cursor-pointer py-4"
              >
                <span className="block h-1 w-5 overflow-hidden rounded-full bg-aktif min-[360px]:w-8">
                  <span data-isi={i} className="block size-full origin-left scale-x-0 bg-aksen" />
                </span>
              </button>
            ))}
          </div>
          {!reduksi && (
            <button
              type="button"
              onClick={() => setDijeda((d) => !d)}
              aria-label={dijeda ? "Lanjutkan" : "Jeda"}
              className={tombolKontrol}
            >
              {dijeda ? <Play aria-hidden size={20} /> : <Pause aria-hidden size={20} />}
            </button>
          )}
          {pakaiTrailer && trailerTampil && (
            <button
              type="button"
              onClick={() => setSuara((s) => !s)}
              aria-label={suara ? "Matikan suara trailer" : "Nyalakan suara trailer"}
              className={tombolKontrol}
            >
              {suara ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
