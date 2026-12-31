"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { gsap } from "@/lib/gsap/gsap";
import { useMiring } from "@/lib/gsap/interaksi";
import { DURASI } from "@/lib/gsap/motion";
import { gambarTmdb } from "@/lib/tmdb/image";
import { belumRilis, formatTanggal } from "@/lib/tanggal";
import { LABEL_TOMBOL, type Tombol } from "@/lib/tombol";
import type { JudulKartu } from "@/lib/tmdb/types";

type Status = { tombol: Tombol["jenis"]; tanggalRilis: string | null };

/** Status dihitung di server, diminta hanya saat kartu disorot. */
export function useStatus(j: JudulKartu) {
  const [status, setStatus] = useState<Status | null>(null);
  const diminta = useRef(false);

  const ambilStatus = async () => {
    if (diminta.current) return;
    diminta.current = true;
    try {
      const res = await fetch(`/api/status/${j.jenis}/${j.id}`);
      if (!res.ok) throw new Error();
      setStatus(await res.json());
    } catch {
      diminta.current = false;
    }
  };

  return { status, ambilStatus };
}

/** `polos`: tanpa info di atas gambar, untuk kisi yang menuliskannya di bawah kartu. */
export function Kartu({ judul: j, polos }: { judul: JudulKartu; polos?: boolean }) {
  const { status, ambilStatus } = useStatus(j);
  const { ref: scope, sorot: miring, gerak } = useMiring<HTMLAnchorElement>();
  const [gagalGambar, setGagalGambar] = useState(false);

  const sorot = (ya: boolean) => {
    miring(ya);
    gsap.to(scope.current!.querySelector("[data-info]"), { opacity: ya ? 1 : 0, duration: DURASI.cepat });
  };

  // Tanggal rilis Indonesia dari server menggantikan tanggal daftar bila sudah ada.
  const tanggal = status?.tanggalRilis ?? j.tanggalRilis;
  const segera = belumRilis(tanggal);
  const tahun = tanggal?.slice(0, 4);
  // Sampul film; bila tidak ada, pakai cuplikan lanskap.
  const gambar = j.poster ?? j.backdrop;

  return (
    <Link
      ref={scope}
      href={`/${j.jenis}/${j.id}`}
      aria-label={`${j.judul}${tahun ? ` (${tahun})` : ""}${segera ? `, segera ${formatTanggal(tanggal!)}` : ""}`}
      className="relative block aspect-2/3 overflow-hidden rounded-kartu bg-tint"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        sorot(true);
        ambilStatus();
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && sorot(false)}
      onFocus={() => {
        sorot(true);
        ambilStatus();
      }}
      onPointerMove={gerak}
      onBlur={() => sorot(false)}
    >
      {gambar && !gagalGambar ? (
        <Image
          data-gambar
          src={gambarTmdb(gambar, "w500")}
          alt=""
          fill
          sizes="(min-width: 1280px) 220px, (min-width: 768px) 190px, 128px"
          onError={() => setGagalGambar(true)}
          className="object-cover"
        />
      ) : (
        <span className="grid size-full place-content-center p-3 text-center text-sm font-semibold text-teks-2">
          {j.judul}
        </span>
      )}
      <span
        data-kilau
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(254_255_252/0.22),transparent_55%)] opacity-0"
      />
      {segera && (
        <span aria-hidden className="absolute top-2 right-2 rounded bg-latar/85 px-2 py-0.5 text-xs text-aksen">
          Segera · {formatTanggal(tanggal!)}
        </span>
      )}
      {/* Judul sudah tercetak di poster; tanpa poster, layar sentuh tetap perlu melihatnya. */}
      <span
        data-info
        aria-hidden
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-latar via-latar/85 to-transparent p-2 pt-8 opacity-0 md:p-3 md:pt-10 ${gambar ? "" : "[@media(hover:none)]:opacity-100!"}`}
        hidden={polos}
      >
        <span className="block truncate text-sm font-semibold">{j.judul}</span>
        <span className="block text-xs text-teks-2">
          {[tahun, j.jenis === "film" ? "Film" : "Serial", j.jumlahSuara > 0 && `★ ${j.rating.toFixed(1)}`]
            .filter(Boolean)
            .join(" · ")}
        </span>
        {status && <span className="block text-xs font-semibold">{LABEL_TOMBOL[status.tombol]}</span>}
      </span>
    </Link>
  );
}
