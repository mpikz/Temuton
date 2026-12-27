import { LoaderCircle } from "lucide-react";

/** Tampil segera saat membuka halaman tonton, berbentuk sama seperti halaman pemutar. */
export default function Memuat() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 px-(--tepi) py-4">
      <span className="block h-5 w-36 animate-pulse rounded bg-tint" />
      <span className="block h-8 w-80 max-w-full animate-pulse rounded bg-tint" />
      <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-kartu bg-black">
        <div className="aspect-video w-full bg-black" />
        <div className="flex items-center gap-2 bg-tint p-3">
          <LoaderCircle aria-hidden className="size-5 animate-spin text-aksen" />
          <span className="text-sm text-teks-2">Memuat video…</span>
        </div>
      </div>
    </div>
  );
}
