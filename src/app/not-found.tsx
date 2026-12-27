import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <div className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-rak">Halaman tidak ditemukan</h1>
      <p className="text-teks-2">Alamat yang Anda buka tidak tersedia.</p>
      <Link href="/" className="mx-auto rounded-kartu bg-tombol px-5 py-3 text-aksi hover:bg-aktif">
        Ke Beranda
      </Link>
    </div>
  );
}
