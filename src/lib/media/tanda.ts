import { createHmac, timingSafeEqual } from "node:crypto";

export const LAMA_TAUTAN = 3 * 60 * 60; // detik

function cap(videoId: string, kedaluwarsa: number, rahasia: string) {
  return createHmac("sha256", rahasia).update(`${videoId}.${kedaluwarsa}`).digest("base64url");
}

/** Token ada di jalur URL, sehingga segmen HLS dengan alamat relatif ikut memakainya. */
export function buatToken(videoId: string, rahasia: string, sekarang = Date.now()) {
  const kedaluwarsa = Math.floor(sekarang / 1000) + LAMA_TAUTAN;
  return `${kedaluwarsa}.${cap(videoId, kedaluwarsa, rahasia)}`;
}

export function cekToken(token: string, videoId: string, rahasia: string, sekarang = Date.now()) {
  const [waktu, tanda] = token.split(".");
  const kedaluwarsa = Number(waktu);
  if (!tanda || !Number.isInteger(kedaluwarsa) || kedaluwarsa * 1000 < sekarang) return false;
  const benar = Buffer.from(cap(videoId, kedaluwarsa, rahasia));
  const diberi = Buffer.from(tanda);
  return benar.length === diberi.length && timingSafeEqual(benar, diberi);
}

export function rahasiaMedia() {
  const r = process.env.MEDIA_SIGNING_SECRET;
  return r && r.length >= 32 ? r : null;
}
