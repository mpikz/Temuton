"use client";

export default function Galat({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-rak">Halaman gagal dimuat</h1>
      <p className="text-teks-2">Periksa koneksi Anda, lalu coba lagi.</p>
      <button
        type="button"
        onClick={reset}
        className="mx-auto cursor-pointer rounded-kartu bg-tombol px-5 py-3 text-aksi hover:bg-aktif"
      >
        Coba lagi
      </button>
    </div>
  );
}
