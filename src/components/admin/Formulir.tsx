"use client";

import { useActionState } from "react";
import type { Hasil } from "@/app/admin/actions";

type Props = { aksi: (s: Hasil, f: FormData) => Promise<Hasil>; children: React.ReactNode; tombol: string; nonaktif?: boolean; className?: string };

export function Formulir({ aksi, children, tombol, nonaktif, className = "space-y-3" }: Props) {
  const [hasil, kirim, sibuk] = useActionState(aksi, {});
  return (
    <form action={kirim} className={className}>
      {children}
      <button disabled={sibuk || nonaktif} className="min-h-11 cursor-pointer rounded-kartu bg-tombol px-4 text-aksi hover:bg-aktif disabled:cursor-not-allowed disabled:opacity-50">
        {sibuk ? "Memproses…" : tombol}
      </button>
      {hasil.galat && <p role="alert" className="text-sm text-usia">{hasil.galat}</p>}
      {hasil.pesan && <p role="status" className="text-sm text-aksen">{hasil.pesan}</p>}
    </form>
  );
}

export function Isian({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm text-teks-2">
      {label}
      <input {...props} className="min-h-11 rounded-kartu bg-tombol px-3 text-teks file:mr-3 file:border-0 file:bg-transparent file:text-teks" />
    </label>
  );
}
