export default function Memuat() {
  return (
    <div role="status" aria-live="polite" className="px-(--tepi) pt-6">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden className="animate-pulse space-y-4">
        <div className="aspect-video w-full rounded-kartu bg-tint lg:aspect-auto lg:h-[60vh]" />
        <div className="h-10 w-64 rounded-kartu bg-tombol" />
        <div className="h-5 w-full max-w-145 rounded-kartu bg-tombol" />
        <div className="flex gap-(--jarak-kartu) overflow-hidden pt-8">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-2/3 w-(--lebar-poster) shrink-0 rounded-kartu bg-tombol" />
          ))}
        </div>
      </div>
    </div>
  );
}
