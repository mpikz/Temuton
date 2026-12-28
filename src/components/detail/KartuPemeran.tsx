"use client";

import { User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { useMiring } from "@/lib/gsap/interaksi";
import { MEDIA } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import type { Pemeran } from "@/lib/tmdb/types";

/** Foto TMDB berbanding 2:3, jadi kartu tegak menampilkannya utuh tanpa terpotong. */
export function KartuPemeran({ pemeran: p, urutan }: { pemeran: Pemeran; urutan: number }) {
  const wadah = useRef<HTMLDivElement>(null);
  const { ref, sorot, gerak } = useMiring<HTMLAnchorElement>();

  // Kartu membalik masuk satu per satu saat rak pemeran terlihat.
  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.gerak, () => {
        const q = gsap.utils.selector(wadah);
        gsap
          .timeline({
            delay: (urutan % 10) * 0.08,
            scrollTrigger: { trigger: wadah.current, start: "top 92%", once: true },
          })
          .from(wadah.current, { opacity: 0, y: 36, rotationY: -55, transformPerspective: 800, duration: 0.8, ease: "power3.out" })
          .from(q("[data-teks]"), { opacity: 0, y: 10, duration: 0.4 }, 0.35);
      });
    },
    { scope: wadah },
  );

  return (
    <div ref={wadah}>
      <Link
        ref={ref}
        href={`/pemeran/${p.id}`}
        className="group block rounded-kartu"
        onPointerEnter={(e) => e.pointerType === "mouse" && sorot(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && sorot(false)}
        onPointerMove={gerak}
        onFocus={() => sorot(true)}
        onBlur={() => sorot(false)}
      >
        <span className="relative block aspect-2/3 overflow-hidden rounded-kartu bg-tint">
          {p.foto ? (
            <Image data-gambar src={gambarTmdb(p.foto, "w500")} alt="" fill sizes="(min-width: 768px) 112px, 88px" className="object-cover" />
          ) : (
            <span className="grid h-full place-content-center">
              <User aria-hidden size={40} className="text-teks-2" />
            </span>
          )}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-kartu ring-1 ring-teks/10 ring-inset transition-shadow group-hover:ring-2 group-hover:ring-aktif group-focus-visible:ring-2 group-focus-visible:ring-aktif"
          />
        </span>
        <span data-teks className="mt-2 block">
          <span className="block truncate text-sm font-semibold transition-colors group-hover:text-aksen">{p.nama}</span>
          <span className="block truncate text-xs text-teks-2">{p.peran}</span>
        </span>
      </Link>
    </div>
  );
}
