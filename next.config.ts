import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Izinkan dev server dibuka lewat 127.0.0.1 (bukan hanya localhost) agar HMR tidak diblokir.
  allowedDevOrigins: ["127.0.0.1"],
  // Bukti izin (maks. 8 MB) dikirim lewat Server Action.
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  images: {
    // Gambar TMDB sudah tersedia dalam ukuran tepat (w185/w300/w500/w1280) langsung dari CDN TMDB,
    // sehingga tidak menghabiskan kuota Image Optimization Vercel Hobby dan tidak pernah gagal/402.
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" }],
  },
};

export default nextConfig;
