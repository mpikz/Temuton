"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Unggah dengan kemajuan; selama diproses halaman disegarkan berkala. */
export function UnggahVideo({ videoId, diproses }: { videoId: string; diproses: boolean }) {
  const router = useRouter();
  const [persen, setPersen] = useState<number | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    if (!diproses) return;
    const t = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(t);
  }, [diproses, router]);

  const unggah = (berkas: File) => {
    setGalat(null);
    setPersen(0);
    const x = new XMLHttpRequest();
    x.open("PUT", `/api/admin/video/${videoId}/sumber`);
    x.upload.onprogress = (e) => e.lengthComputable && setPersen(Math.round((e.loaded / e.total) * 100));
    x.onerror = () => {
      setPersen(null);
      setGalat("Unggahan terputus.");
    };
    x.onload = () => {
      setPersen(null);
      if (x.status !== 202) {
        let pesan = "Unggahan gagal.";
        try {
          pesan = JSON.parse(x.responseText).galat ?? pesan;
        } catch {}
        setGalat(pesan);
      }
      router.refresh();
    };
    x.send(berkas);
  };

  return (
    <div className="space-y-2">
      <label className="flex flex-col gap-1 text-sm text-teks-2">
        Berkas video (MP4, MOV, MKV, WebM)
        <input
          type="file"
          accept="video/*,.mkv"
          disabled={diproses || persen !== null}
          onChange={(e) => e.target.files?.[0] && unggah(e.target.files[0])}
          className="min-h-11 rounded-kartu bg-tombol p-2 text-teks disabled:opacity-50"
        />
      </label>
      {persen !== null && <p role="status">Mengunggah {persen}%</p>}
      {diproses && <p role="status" className="text-aksen">Sedang diubah ke HLS…</p>}
      {galat && <p role="alert" className="text-usia">{galat}</p>}
    </div>
  );
}
