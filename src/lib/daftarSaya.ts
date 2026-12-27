"use client";

import { useSyncExternalStore } from "react";
import type { JudulKartu } from "@/lib/tmdb/types";

const KUNCI = "temuton:daftar-saya";
const pendengar = new Set<() => void>();
let mentahTerakhir: string | null = null;
let hasilTerakhir: JudulKartu[] = [];

/** Isi localStorage bisa rusak atau diubah pengguna, jadi diperiksa dulu. */
export function uraiDaftar(mentah: string | null): JudulKartu[] {
  try {
    const data: unknown = JSON.parse(mentah ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(
      (j): j is JudulKartu =>
        !!j && Number.isInteger(j.id) && (j.jenis === "film" || j.jenis === "serial") && typeof j.judul === "string",
    );
  } catch {
    return [];
  }
}

function baca() {
  let mentah: string | null = null;
  try {
    mentah = localStorage.getItem(KUNCI);
  } catch {
    // Penyimpanan diblokir: daftar dianggap kosong.
  }
  if (mentah !== mentahTerakhir) {
    mentahTerakhir = mentah;
    hasilTerakhir = uraiDaftar(mentah);
  }
  return hasilTerakhir;
}

function langganan(ubah: () => void) {
  pendengar.add(ubah);
  window.addEventListener("storage", ubah);
  return () => {
    pendengar.delete(ubah);
    window.removeEventListener("storage", ubah);
  };
}

export function ubahDaftar(j: JudulKartu) {
  const lama = baca();
  const sama = (x: JudulKartu) => x.id === j.id && x.jenis === j.jenis;
  const { id, jenis, judul, poster, backdrop, tanggalRilis, rating, jumlahSuara } = j;
  const baru = lama.some(sama)
    ? lama.filter((x) => !sama(x))
    : [{ id, jenis, judul, poster, backdrop, tanggalRilis, rating, jumlahSuara }, ...lama];
  try {
    localStorage.setItem(KUNCI, JSON.stringify(baru));
  } catch {
    return false;
  }
  pendengar.forEach((p) => p());
  return true;
}

/** Mengembalikan judul yang baru dihapus ke posisi semula. */
export function sisipkanDaftar(j: JudulKartu, posisi: number) {
  const baru = baca().filter((x) => !(x.id === j.id && x.jenis === j.jenis));
  baru.splice(posisi, 0, j);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(baru));
  } catch {
    return;
  }
  pendengar.forEach((p) => p());
}

/** `null` selama belum dibaca di browser. */
export function useDaftarSaya() {
  return useSyncExternalStore<JudulKartu[] | null>(langganan, baca, () => null);
}
