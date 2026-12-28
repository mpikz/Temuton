"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

/** Kembali ke halaman sebelumnya; bila halaman ini dibuka langsung, ke Beranda. */
export function TombolKembali({ className = "" }: { className?: string }) {
  const router = useRouter();
  const kembali = () => {
    // canGoBack hanya benar bila riwayat sebelumnya masih di situs ini.
    const nav = (window as { navigation?: { canGoBack: boolean } }).navigation;
    if (nav ? nav.canGoBack : window.history.length > 1) router.back();
    else router.push("/");
  };

  return (
    <button
      type="button"
      onClick={kembali}
      aria-label="Kembali"
      className={`group grid size-11 cursor-pointer place-content-center rounded-full border border-teks/15 bg-latar/60 backdrop-blur transition-[background-color,transform] hover:bg-aktif motion-safe:active:scale-95 ${className}`}
    >
      <ArrowLeft aria-hidden size={20} className="transition-transform motion-safe:group-hover:-translate-x-1" />
    </button>
  );
}
