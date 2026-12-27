"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap/gsap";
import { MEDIA } from "@/lib/gsap/motion";

const TUJUAN = /^\/(film|serial|pemeran)\/\d+$/;

type Lapisan = { tujuan: string; wadah: HTMLElement; kotak: HTMLElement; gambar: HTMLImageElement; tirai: HTMLElement; asal: DOMRect; waktu: number };

/**
 * Transisi "elemen bersama": gambar kartu yang diklik berubah menjadi gambar besar di halaman tujuan.
 * Halaman tujuan menandai tempat mendaratnya dengan [data-tujuan], teksnya dengan [data-teks-detail].
 * Hanya transform dan opacity; gambar diskala balik supaya tidak pernah gepeng.
 */
export function Melebar() {
  const path = usePathname();
  const lapisan = useRef<Lapisan | null>(null);

  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (window.matchMedia(MEDIA.reduksi).matches || lapisan.current) return;
      const tautan = (e.target as Element).closest?.("a[href]");
      const tujuan = tautan?.getAttribute("href") ?? "";
      const asli = tautan?.querySelector("img");
      if (!asli || tautan!.hasAttribute("data-tahan") && window.matchMedia("(hover: none)").matches) return;
      if (!TUJUAN.test(tujuan) || tujuan === window.location.pathname) return;

      const bingkai = asli.parentElement!;
      const asal = bingkai.getBoundingClientRect();
      const wadah = document.createElement("div");
      wadah.setAttribute("aria-hidden", "true");
      wadah.dataset.melebar = "";
      wadah.className = "pointer-events-none fixed inset-0 z-100 overflow-hidden";
      // Tirai menutup isi halaman saja; menu tetap di tempat agar terasa satu aplikasi.
      const tirai = document.createElement("div");
      tirai.className = "absolute inset-0 bg-latar opacity-0 md:left-(--lebar-menu) max-md:bottom-18";
      const kotak = document.createElement("div");
      kotak.className = "absolute overflow-hidden bg-tint";
      Object.assign(kotak.style, {
        left: `${asal.left}px`,
        top: `${asal.top}px`,
        width: `${asal.width}px`,
        height: `${asal.height}px`,
        borderRadius: getComputedStyle(bingkai).borderRadius,
      });
      const gambar = document.createElement("img");
      gambar.src = asli.currentSrc || asli.src;
      gambar.alt = "";
      gambar.className = "absolute inset-0 size-full object-cover";
      kotak.append(gambar);
      wadah.append(tirai, kotak);
      document.body.append(wadah);

      lapisan.current = {
        tujuan,
        wadah,
        kotak,
        gambar,
        tirai,
        asal,
        // Cadangan bila halaman tujuan tidak pernah muncul.
        waktu: window.setTimeout(() => {
          lapisan.current = null;
          wadah.remove();
        }, 8000),
      };
      gsap.to(tirai, { opacity: 1, duration: 0.3 });
    };
    document.addEventListener("click", klik, true);
    return () => document.removeEventListener("click", klik, true);
  }, []);

  useEffect(() => {
    const l = lapisan.current;
    if (!l || l.tujuan !== path) return;
    let bingkai = 0;
    let terlihat = 0;

    const lepas = () => {
      clearTimeout(l.waktu);
      lapisan.current = null;
    };

    const mendarat = (tempat: HTMLElement, besar: HTMLImageElement | null) => {
      lepas();
      const akhir = tempat.getBoundingClientRect();
      const teks = Array.from(document.querySelectorAll<HTMLElement>("main [data-teks-detail] > *"));
      gsap.set(teks, { opacity: 0, y: 32 });

      // Gambar tujuan dan gradiennya memudar masuk di atas gambar kartu, lalu pergantiannya tak terlihat.
      const atas = document.createElement("div");
      atas.className = "absolute inset-0 opacity-0";
      if (besar) {
        const salinan = besar.cloneNode() as HTMLImageElement;
        salinan.removeAttribute("srcset");
        salinan.src = besar.currentSrc || besar.src;
        atas.append(salinan);
      }
      tempat.querySelectorAll("[data-gradien]").forEach((g) => atas.append(g.cloneNode()));
      const isi = document.createElement("div");
      isi.className = "absolute inset-0";
      isi.append(l.gambar, atas);
      l.kotak.append(isi);
      Object.assign(l.kotak.style, {
        left: `${akhir.left}px`,
        top: `${akhir.top}px`,
        width: `${akhir.width}px`,
        height: `${akhir.height}px`,
        borderRadius: getComputedStyle(tempat).borderRadius,
      });

      const a = l.asal;
      const dx = a.left + a.width / 2 - (akhir.left + akhir.width / 2);
      const dy = a.top + a.height / 2 - (akhir.top + akhir.height / 2);
      const jalan = { t: 0 };
      const gambarPosisi = () => {
        const sisa = 1 - jalan.t;
        const sx = 1 + (a.width / akhir.width - 1) * sisa;
        const sy = 1 + (a.height / akhir.height - 1) * sisa;
        const k = Math.max(sx, sy);
        gsap.set(l.kotak, { x: dx * sisa, y: dy * sisa, scaleX: sx, scaleY: sy });
        gsap.set(isi, { scaleX: k / sx, scaleY: k / sy });
      };
      gambarPosisi();

      gsap
        .timeline({ onComplete: () => l.wadah.remove() })
        .to(jalan, { t: 1, duration: 0.7, ease: "expo.inOut", onUpdate: gambarPosisi }, 0)
        .to(atas, { opacity: 1, duration: 0.4 }, 0.3)
        .to(l.tirai, { opacity: 0, duration: 0.4 }, 0.45)
        .to(l.kotak, { opacity: 0, duration: 0.25 }, 0.72)
        .to(teks, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, clearProps: "transform" }, 0.7);
    };

    // Tunggu judul halaman tujuan, lalu (sebentar) gambarnya.
    const cek = (waktu: number) => {
      if (!document.querySelector("main h1")) {
        bingkai = requestAnimationFrame(cek);
        return;
      }
      terlihat ||= waktu;
      const tempat = document.querySelector<HTMLElement>("main [data-tujuan]");
      const besar = tempat?.querySelector("img") ?? null;
      if (besar && !besar.complete && waktu - terlihat < 900) {
        bingkai = requestAnimationFrame(cek);
        return;
      }
      if (tempat) return mendarat(tempat, besar);
      lepas();
      gsap.to(l.wadah, { opacity: 0, duration: 0.35, onComplete: () => l.wadah.remove() });
    };
    bingkai = requestAnimationFrame(cek);
    return () => cancelAnimationFrame(bingkai);
  }, [path]);

  return null;
}
