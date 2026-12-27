import "server-only";
import { penyimpananLokal } from "./lokal";

/** Ganti implementasi di sini untuk memakai penyimpanan atau layanan transcoding lain. */
export interface PenyimpananVideo {
  simpanSumber(videoId: string, isi: ReadableStream<Uint8Array>, maksByte: number): Promise<void>;
  /** Mengubah sumber menjadi HLS multi-kualitas. */
  proses(videoId: string): Promise<void>;
  simpanSubtitle(videoId: string, bahasa: string, isi: string): Promise<void>;
  buka(videoId: string, jalur: string): Promise<{ isi: ReadableStream<Uint8Array>; ukuran: number; tipe: string } | null>;
}

export const penyimpanan = (): PenyimpananVideo => penyimpananLokal;
