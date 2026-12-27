type Ukuran = "w92" | "w185" | "w300" | "w500" | "w780" | "w1280" | "original";

/** URL sumber gambar TMDB (atau logo lokal di /layanan), untuk dipakai bersama next/image. */
export function gambarTmdb(path: string, ukuran: Ukuran = "w780") {
  // Logo layanan hasil generate lokal (public/layanan/*.png) tidak lewat TMDB.
  if (path.startsWith("/layanan/")) return path;
  return `https://image.tmdb.org/t/p/${ukuran}${path}`;
}
