/** Hari ini di Indonesia (WIB), format YYYY-MM-DD. */
export function hariIni(sekarang = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(sekarang);
}

export function belumRilis(tanggal: string | null, sekarang = new Date()) {
  return !!tanggal && tanggal > hariIni(sekarang);
}

export function formatTanggal(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${tanggal}T00:00:00Z`));
}

export function formatDurasi(menit: number) {
  const jam = Math.floor(menit / 60);
  return jam ? `${jam} j ${menit % 60} mnt` : `${menit} mnt`;
}
