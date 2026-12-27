/**
 * Negara penonton diambil dari header CDN (Vercel atau Cloudflare). Tanpa CDN seperti itu
 * negara tidak diketahui dan pembatasan wilayah tidak bisa diterapkan.
 */
export function wilayahDiizinkan(headers: Headers, wilayah: string[]) {
  const negara = headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry");
  return !negara || wilayah.includes("DUNIA") || wilayah.includes(negara.toUpperCase());
}
