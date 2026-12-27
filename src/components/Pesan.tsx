import Link from "next/link";
import { GalatTmdb } from "@/lib/tmdb/client";

/** Keadaan kosong atau gagal. */
export function Pesan({ judul, isi, beranda }: { judul: string; isi?: string; beranda?: boolean }) {
  return (
    <div role="status" className="grid min-h-[50dvh] place-content-center gap-3 p-6 text-center">
      <h2 className="text-rak">{judul}</h2>
      {isi && <p className="max-w-145 text-teks-2">{isi}</p>}
      {beranda && (
        <Link href="/" className="mx-auto rounded-kartu bg-tombol px-5 py-3 text-aksi hover:bg-aktif">
          Ke Beranda
        </Link>
      )}
    </div>
  );
}

export function PesanGalat({ galat }: { galat: unknown }) {
  return galat instanceof GalatTmdb && galat.jenis === "belum-dikonfigurasi" ? (
    <Pesan judul="TMDB belum dikonfigurasi" isi="Isi TMDB_READ_ACCESS_TOKEN di berkas .env.local, lalu jalankan ulang server." />
  ) : (
    <Pesan judul="Data gagal dimuat" isi="Coba muat ulang halaman beberapa saat lagi." beranda />
  );
}
