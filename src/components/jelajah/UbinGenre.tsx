"use client";

import Image from "next/image";
import Link from "next/link";
import { useMiring } from "@/lib/gsap/interaksi";
import { gambarTmdb } from "@/lib/tmdb/image";

export function UbinGenre({ href, nama, gambar }: { href: string; nama: string; gambar: string | null }) {
  const { ref: scope, sorot, gerak } = useMiring<HTMLAnchorElement>();

  return (
    <Link
      ref={scope}
      href={href}
      className="relative block aspect-video overflow-hidden rounded-kartu bg-tint"
      onPointerEnter={(e) => e.pointerType === "mouse" && sorot(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && sorot(false)}
      onFocus={() => sorot(true)}
      onPointerMove={gerak}
      onBlur={() => sorot(false)}
    >
      {gambar && (
        <Image
          data-gambar
          src={gambarTmdb(gambar)}
          alt=""
          fill
          sizes="(min-width: 1024px) 320px, (min-width: 768px) 30vw, 50vw"
          className="object-cover"
        />
      )}
      <span
        data-kilau
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(254_255_252/0.22),transparent_55%)] opacity-0"
      />
      {/* Gradien menjaga nama genre tetap kontras di atas gambar apa pun. */}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-latar via-latar/60 to-latar/10" />
      <span className="absolute inset-x-0 bottom-0 p-3 text-rak md:p-4">{nama}</span>
    </Link>
  );
}
