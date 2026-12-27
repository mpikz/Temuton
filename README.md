# Temuton

Katalog film dan serial berbahasa Indonesia dengan tampilan responsif dan animasi interaktif, dibangun dengan Next.js.

## Tangkapan layar

![Beranda dengan banner dan Top 10](docs/tangkapan-layar/beranda.jpg)

| Rak per layanan | Halaman Film |
|---|---|
| ![Rak Trending, Netflix, dan Disney Plus](docs/tangkapan-layar/rak-layanan.jpg) | ![Kisi poster dengan filter](docs/tangkapan-layar/film.jpg) |

| Detail film | Trailer, pemeran, dan judul serupa |
|---|---|
| ![Detail film dengan sinopsis](docs/tangkapan-layar/detail.jpg) | ![Daftar pemeran dan judul serupa](docs/tangkapan-layar/pemeran.jpg) |

![Halaman Kategori](docs/tangkapan-layar/kategori.jpg)

### Tampilan ponsel

<p>
  <img src="docs/tangkapan-layar/ponsel-beranda.jpg" alt="Beranda di ponsel" width="270">
  <img src="docs/tangkapan-layar/ponsel-film.jpg" alt="Halaman Film di ponsel" width="270">
</p>

Poster, foto, dan trailer pada gambar adalah milik pemegang hak masing-masing.

## Fitur

- **Beranda** dengan banner berganti (efek transisi cair), Top 10 model accordion, dan rak per layanan streaming
- **Jelajah** film, serial, dan kategori dengan filter genre, tahun, negara, serta layanan
- **Halaman detail** berisi sinopsis Indonesia, trailer, pemeran, dan judul serupa
- **Pencarian** dengan saran langsung
- **My List** tersimpan di perangkat, lengkap dengan urutan, filter, dan urungkan hapus
- **Panel admin** untuk mengelola video beserta catatan izin tayangnya
- Menghormati pengaturan *reduced motion* perangkat

## Teknologi

| Bagian | Teknologi |
|---|---|
| Aplikasi | Next.js 16 (App Router), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, Lucide |
| Animasi | GSAP 3 (ScrollTrigger, Flip, ScrollTo), WebGL |
| Data | TMDB API atau layanan katalog lokal |
| Admin | Supabase, ffmpeg, HLS |
| Pengujian | Vitest |

## Memulai

Prasyarat: Node.js 20.9 atau lebih baru.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Buka http://localhost:3000.

## Konfigurasi

Semua nilai diisi di `.env.local`. Berkas ini tidak boleh ikut di-commit.

| Variabel | Kegunaan |
|---|---|
| `TMDB_READ_ACCESS_TOKEN` atau `TMDB_API_KEY` | Memakai TMDB sebagai sumber katalog |
| `KATALOG_API` | Alamat layanan katalog lokal, dipakai bila kunci TMDB di atas kosong |
| `TMDB_DETAIL_KEY` | Opsional: pemeran, trailer, dan sinopsis Indonesia untuk katalog lokal |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Database dan login admin |
| `MEDIA_SIGNING_SECRET` | Penandatangan URL video, minimal 32 karakter acak |
| `VIDEO_DIR`, `FFMPEG_PATH`, `FFPROBE_PATH` | Opsional: lokasi video dan ffmpeg |

## Panel admin

1. Jalankan [supabase/migrations/0001_tahap4.sql](supabase/migrations/0001_tahap4.sql) di SQL Editor Supabase (aktifkan `pg_cron` lebih dulu).
2. Matikan pendaftaran publik, buat pengguna admin, lalu daftarkan:

   ```sql
   insert into public.admin select id from auth.users where email = 'EMAIL_ADMIN';
   ```

3. Isi variabel Supabase dan `MEDIA_SIGNING_SECRET`, lalu buka `/admin/masuk`.

Video disimpan dan di-transcode di disk (`VIDEO_DIR`), sehingga butuh server yang terus berjalan, bukan hosting serverless.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm test` | Menjalankan tes |
| `npm run typecheck` | Pemeriksaan tipe |

## Struktur

```
src/app         halaman dan API
src/components  komponen antarmuka
src/lib         akses data, animasi, dan utilitas
supabase        skema database
tests           pengujian
docs            spesifikasi
```

## Hak cipta

Hanya unggah dan tayangkan video yang Anda miliki haknya. Logo layanan adalah merek dagang pemiliknya dan dipakai untuk menunjukkan ketersediaan saja.

## Atribusi

This product uses the TMDB API but is not endorsed or certified by TMDB. Informasi ketersediaan layanan berasal dari JustWatch.
