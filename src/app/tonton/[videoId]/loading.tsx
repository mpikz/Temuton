import { ChevronLeft, Cloud } from "lucide-react";

/** Tampil segera saat membuka halaman tonton, selaras dengan layar pemuatan pemutar sinematik. */
export default function Memuat() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center text-white select-none"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(129,22,224,0.18),rgba(0,0,0,0)_62%)]"
      />

      <div aria-hidden className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
        <span className="grid size-10 place-content-center text-white/80">
          <ChevronLeft size={28} strokeWidth={2.2} />
        </span>
        <span className="grid size-10 place-content-center text-white/80">
          <Cloud size={24} className="fill-current" />
        </span>
      </div>

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        <div className="mb-6 h-16 w-56 animate-pulse rounded-lg bg-white/10 sm:h-20 sm:w-72" />
        <p className="mb-4 text-xs font-bold tracking-[0.14em] text-white uppercase sm:text-sm">
          CONNECTING TO TEMUTON | HD
          <span aria-hidden className="animate-kursor ml-0.5 inline-block">
            _
          </span>
        </p>
        <div className="mb-4 h-[3px] w-64 overflow-hidden rounded-full bg-white/20 sm:w-80">
          <div className="h-full w-1/4 animate-pulse rounded-full bg-white" />
        </div>
        <p className="flex items-center gap-2 text-xs font-medium text-white/90 sm:text-sm">
          <span>Temuton | HD</span>
          <span aria-hidden className="text-white/35">
            /
          </span>
          <span>Source 01</span>
        </p>
      </div>

      <p className="absolute inset-x-6 bottom-6 z-10 text-center text-xs text-white/75 sm:bottom-8 sm:text-sm">
        Periksa koneksi internet Anda jika terjadi buffering.
      </p>
    </div>
  );
}
