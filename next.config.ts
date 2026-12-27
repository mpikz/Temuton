import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Izinkan dev server dibuka lewat 127.0.0.1 (bukan hanya localhost) agar HMR tidak diblokir.
  allowedDevOrigins: ["127.0.0.1"],
  // Bukti izin (maks. 8 MB) dikirim lewat Server Action.
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  images: {
    // Gambar TMDB dilayani lewat domain sendiri (/_next/image): format modern,
    // ukuran sesuai layar, dan tidak bergantung pada akses pengunjung ke TMDB.
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24,
  },
};

export default nextConfig;
