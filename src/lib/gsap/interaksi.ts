"use client";

import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { Flip, gsap, ScrollTrigger, useGSAP } from "./gsap";
import { DURASI, MEDIA, segarkanScrollTrigger } from "./motion";

const reduksi = () => window.matchMedia(MEDIA.reduksi).matches;

/**
 * Kartu miring 3D mengikuti kursor, dengan gambar bergeser berlawanan dan kilau cahaya.
 * Anak opsional: [data-gambar] dan [data-kilau]. Hanya transform dan opacity.
 */
export function useMiring<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const { contextSafe } = useGSAP({ scope: ref });
  const ke = (target: Element | null, nilai: gsap.TweenVars) =>
    target && gsap.to(target, { duration: DURASI.sedang, overwrite: "auto", ...nilai });

  const sorot = contextSafe((ya: boolean) => {
    const el = ref.current!;
    const diam = reduksi();
    ke(el, { scale: ya && !diam ? 1.06 : 1, rotationX: 0, rotationY: 0, duration: DURASI.cepat });
    ke(el.querySelector("[data-gambar]"), { scale: ya && !diam ? 1.12 : 1, xPercent: 0, yPercent: 0 });
    ke(el.querySelector("[data-kilau]"), { opacity: ya && !diam ? 1 : 0, duration: DURASI.cepat });
  });

  const gerak = contextSafe((e: PointerEvent) => {
    if (e.pointerType !== "mouse" || reduksi()) return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ke(el, { rotationY: x * 12, rotationX: -y * 12, scale: 1.06, transformPerspective: 700 });
    ke(el.querySelector("[data-gambar]"), { xPercent: -x * 5, yPercent: -y * 5, scale: 1.12 });
    ke(el.querySelector("[data-kilau]"), { x: x * r.width, y: y * r.height, opacity: 1 });
  });

  return { ref, sorot, gerak };
}

/** Tombol utama tertarik halus ke arah kursor. */
export function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const { contextSafe } = useGSAP({ scope: ref });

  const onPointerMove = contextSafe((e: PointerEvent) => {
    if (e.pointerType !== "mouse" || reduksi()) return;
    const r = ref.current!.getBoundingClientRect();
    gsap.to(ref.current, {
      x: (e.clientX - r.left - r.width / 2) * 0.18,
      y: (e.clientY - r.top - r.height / 2) * 0.3,
      duration: DURASI.sedang,
      overwrite: "auto",
    });
  });
  const onPointerLeave = contextSafe(() => {
    gsap.to(ref.current, { x: 0, y: 0, duration: DURASI.sedang, overwrite: "auto" });
  });

  return { ref, onPointerMove, onPointerLeave };
}

let sudahTampil = false;

/** Anak-anak kisi muncul bergantian saat masuk layar, sekali saja. Pergantian isi ditangani useSaring. */
export function useMuncul(wadah: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      // Saat halaman pertama dibuka, yang sudah terlihat dibiarkan agar tidak berkedip (dan LCP tetap cepat).
      const lewati = !sudahTampil;
      sudahTampil = true;
      const butir = (Array.from(wadah.current?.children ?? []) as HTMLElement[]).filter(
        (el) => !lewati || el.getBoundingClientRect().top > window.innerHeight,
      );
      if (!butir.length) return;
      const diam = reduksi();
      gsap.set(butir, { opacity: 0, y: diam ? 0 : 40, scale: diam ? 1 : 0.92 });
      ScrollTrigger.batch(butir, {
        once: true,
        start: "top 95%",
        onEnter: (masuk) =>
          gsap.to(masuk, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: diam ? DURASI.cepat : 0.6,
            stagger: diam ? 0 : 0.05,
            overwrite: true,
          }),
      });
      segarkanScrollTrigger();
    },
    { scope: wadah },
  );
}

/**
 * Animasi "flexbox filtering" GSAP: butir yang tidak lagi cocok mengecil lalu hilang, yang tetap
 * meluncur ke posisi barunya (Flip), dan yang baru muncul membesar. Butir wajib punya data-flip-id.
 * Render `tampil`, bukan daftar aslinya: daftar baru dipakai setelah butir lama selesai keluar.
 */
export function useSaring<T>(
  wadah: RefObject<HTMLElement | null>,
  daftar: T[],
  idOf: (butir: T) => string,
  /** Halaman hasil; ganti halaman pada saringan yang sama digeser ke samping. */
  letak?: { kelompok: string; halaman: number },
) {
  const [tampil, setTampil] = useState(daftar);
  const posisi = useRef<Flip.FlipState | null>(null);
  const sebelumnya = useRef(letak);
  const arah = useRef(0);
  const kunci = daftar.map(idOf).join("|");
  const butir = () => Array.from(wadah.current?.children ?? []) as HTMLElement[];
  // Butirnya sama tetapi isinya baru (mis. tautan genre Film → Serial): pakai langsung tanpa animasi.
  if (tampil !== daftar && kunci === tampil.map(idOf).join("|")) setTampil(daftar);

  // Tahap 1: keluarkan yang tidak cocok, catat posisi yang tetap.
  const { contextSafe } = useGSAP({ scope: wadah });
  useGSAP(
    () => {
      const lama = sebelumnya.current;
      sebelumnya.current = letak;
      arah.current = letak && lama && lama.kelompok === letak.kelompok ? Math.sign(letak.halaman - lama.halaman) : 0;
      const semua = butir();
      if (kunci === tampil.map(idOf).join("|")) return;
      // Hentikan sisa animasi, termasuk pemicu "muncul saat digulir" yang bisa menimpa gerak Flip.
      ScrollTrigger.getAll().forEach((t) => semua.includes(t.trigger as HTMLElement) && t.kill());
      gsap.killTweensOf(semua);
      gsap.set(semua, { clearProps: "opacity,transform" });
      if (reduksi()) {
        if (arah.current) window.scrollTo(0, 0);
        setTampil(daftar);
        gsap.fromTo(wadah.current, { opacity: 0 }, { opacity: 1, duration: DURASI.cepat });
        return;
      }
      const baru = new Set(arah.current ? [] : daftar.map(idOf));
      const tetap = semua.filter((el) => baru.has(el.dataset.flipId!));
      const ganti = contextSafe(() => {
        posisi.current = Flip.getState(tetap);
        setTampil(daftar);
      });
      const keluar = semua.filter((el) => !baru.has(el.dataset.flipId!));
      if (!keluar.length) ganti();
      else if (arah.current) gsap.to(keluar, { opacity: 0, x: -80 * arah.current, duration: 0.25, stagger: 0.01, ease: "power2.in", onComplete: ganti });
      else gsap.to(keluar, { opacity: 0, scale: 0.4, duration: 0.3, ease: "power2.in", onComplete: ganti });
    },
    { dependencies: [kunci] },
  );

  // Tahap 2: daftar baru sudah dirender.
  useGSAP(
    () => {
      const sebelum = posisi.current;
      if (!sebelum) return;
      posisi.current = null;
      const semua = butir();
      if (arah.current) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        gsap.fromTo(
          semua,
          { opacity: 0, x: 80 * arah.current, scale: 1 },
          { opacity: 1, x: 0, duration: 0.5, delay: 0.15, stagger: 0.03, overwrite: true, onComplete: segarkanScrollTrigger },
        );
        return;
      }
      const lama = new Set(sebelum.targets.map((el) => (el as HTMLElement).dataset.flipId));
      const masuk = semua.filter((el) => !lama.has(el.dataset.flipId));
      gsap.set(semua, { clearProps: "opacity,transform" });
      Flip.from(sebelum, {
        targets: semua.filter((el) => lama.has(el.dataset.flipId)),
        duration: 0.6,
        ease: "power2.inOut",
        scale: true,
        stagger: 0.02,
      });
      gsap.fromTo(
        masuk,
        { opacity: 0, scale: 0.4 },
        { opacity: 1, scale: 1, duration: 0.5, delay: 0.1, stagger: 0.03, onComplete: segarkanScrollTrigger },
      );
      segarkanScrollTrigger();
    },
    { dependencies: [tampil] },
  );

  return tampil;
}
