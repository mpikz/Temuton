<div align="center">
  <a href="https://temuton-id.vercel.app">
    <img src="public/logo-temuton.png" alt="Temuton" width="320" />
  </a>

  <p><strong>Platform katalog & streaming film, serial, anime, dan drama Asia berbahasa Indonesia.</strong></p>

  <p>
    <a href="https://temuton-id.vercel.app">
      <img src="https://img.shields.io/badge/Live%20Demo-temuton--id.vercel.app-d0ff00?style=for-the-badge&logo=vercel&logoColor=000000" alt="Live Demo" />
    </a>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  </p>
</div>

---

## Tentang Proyek

**Temuton** adalah aplikasi web modern berbasis **Next.js App Router** untuk menjelajahi dan menonton film, serial TV, anime, hingga drama Asia (K-Drama, K-Movie, J-Drama, C-Drama, Pinoy Movie, dan Film Indonesia). Dirancang dengan pendekatan *mobile-first*, animasi transisi mulus menggunakan **GSAP 3** dan **WebGL**, serta integrasi penuh dengan **TMDB API**.

---

## Pratinjau Antarmuka

### Tampilan Desktop

![Beranda Temuton dengan Hero Banner dan Top 10](docs/tangkapan-layar/beranda.jpg)

| Pilih Layanan, Trending & Film Indonesia | Jelajah Katalog Film |
| :---: | :---: |
| ![Pilih layanan, Trending, dan Film Indonesia](docs/tangkapan-layar/rak-layanan.jpg) | ![Kisi poster dengan filter](docs/tangkapan-layar/film.jpg) |

| Halaman Detail & Trailer Latar Otomatis | Pemeran & Rekomendasi Serupa |
| :---: | :---: |
| ![Detail film dengan trailer latar otomatis](docs/tangkapan-layar/detail.jpg) | ![Daftar pemeran dan judul serupa](docs/tangkapan-layar/pemeran.jpg) |

![Halaman Kategori](docs/tangkapan-layar/kategori.jpg)

### Tampilan Ponsel

<div align="center">
  <img src="docs/tangkapan-layar/ponsel-beranda.jpg" alt="Beranda di ponsel" width="270" />
  &nbsp;&nbsp;&nbsp;
  <img src="docs/tangkapan-layar/ponsel-film.jpg" alt="Halaman Film di ponsel" width="270" />
</div>

<sub>*Seluruh poster, foto pemeran, dan trailer merupakan hak cipta masing-masing pemegang hak.*</sub>

---

## Fitur Utama

### Katalog & Eksplorasi
- **Beranda Dinamis** — Hero banner karusel dengan efek transisi cair (*WebGL shader*), **Top 10** bergaya akordeon interaktif, baris **Pilih Layanan** dengan efek *brand glow* saat hover, serta rak kurasi **Trending**, **Film Indonesia**, **Anime**, **K-Drama**, **K-Movie**, **J-Drama**, **C-Drama**, dan **Pinoy Movie**.
- **Jelajah & Filter Lengkap** — Saring film dan serial berdasarkan genre, tahun rilis, negara asal, layanan streaming, dan urutan popularitas/rating.
- **Pencarian Instan** — Pencarian real-time untuk film, serial, dan pemeran lengkap dengan saran langsung.

### Detail & Pengalaman Menonton
- **Halaman Detail Sinematik** — Trailer latar berputar otomatis di hero dengan kontrol suara, sinopsis berbahasa Indonesia, daftar episode per musim (grid 2 kolom di desktop), profil pemeran, serta rekomendasi judul serupa.
- **Pemutar Layar Penuh** — Langsung putar film maupun episode serial dari tombol **Tonton sekarang** atau daftar episode, responsif untuk desktop dan ponsel.
- **Transisi Kartu Halus** — Animasi *shared-element* saat kartu poster dibuka menuju halaman detail, sekaligus menghormati preferensi *reduced motion* perangkat.

### Personalisasi & Manajemen
- **My List** — Simpan daftar tontonan langsung di perangkat dengan fitur pengurutan, filter, dan *undo* hapus.
- **Panel Admin (Opsional)** — Pengelolaan katalog video berizin (Supabase + HLS bertanda tangan) bagi skenario *self-hosted media*.

---

## Teknologi

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| **Styling & Ikon** | Tailwind CSS 4, Lucide React |
| **Animasi & Grafis** | GSAP 3 (`ScrollTrigger`, `Flip`, `ScrollTo`), WebGL Shader |
| **Sumber Data** | TMDB API v3/v4 (atau fallback katalog lokal) |
| **Media & Admin** | Embed Player, HLS.js, Supabase, FFmpeg (opsional) |
| **Pengujian** | Vitest |
| **Hosting** | Vercel |

---

## Memulai Secara Lokal

### Prasyarat
- **Node.js 20.9** atau lebih baru
- Kunci API gratis dari [The Movie Database (TMDB)](https://www.themoviedb.org/settings/api)

### Langkah Instalasi

```powershell
# 1. Kloning repositori
git clone https://github.com/mpikz/Temuton.git
cd Temuton

# 2. Pasang dependensi
npm install

# 3. Salin templat environment variable
Copy-Item .env.example .env.local
```

Buka `.env.local` lalu isi salah satu kunci TMDB:

```env
TMDB_API_KEY=your_tmdb_api_key_here
# atau
TMDB_READ_ACCESS_TOKEN=your_tmdb_read_access_token_here
```

Jalankan server pengembangan:

```powershell
npm run dev
```

Akses aplikasi di **http://localhost:3000**.

---

## Variabel Lingkungan

Semua konfigurasi disimpan di `.env.local` (tidak di-commit ke Git).

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `TMDB_API_KEY` / `TMDB_READ_ACCESS_TOKEN` | Ya* | Kunci API TMDB untuk mengambil seluruh data katalog |
| `KATALOG_API` | Tidak | URL backend katalog lokal (dipakai otomatis bila kunci TMDB kosong) |
| `TMDB_DETAIL_KEY` | Tidak | Kunci TMDB tambahan untuk pemeran & trailer pada mode katalog lokal |
| `NEXT_PUBLIC_SUPABASE_URL` | Tidak | URL proyek Supabase (khusus panel admin) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Tidak | Anon key Supabase (khusus panel admin) |
| `SUPABASE_SERVICE_ROLE_KEY` | Tidak | Service role key Supabase (khusus panel admin) |
| `MEDIA_SIGNING_SECRET` | Tidak | Kunci acak min. 32 karakter untuk URL HLS bertanda tangan |
| `VIDEO_DIR`, `FFMPEG_PATH`, `FFPROBE_PATH` | Tidak | Lokasi penyimpanan & biner transcode lokal (khusus mode admin HLS) |

*\*Salah satu dari `TMDB_API_KEY` atau `TMDB_READ_ACCESS_TOKEN` wajib diisi untuk deployment standar di Vercel.*

---

## Deploy ke Vercel

1. Import repositori `mpikz/Temuton` di [Vercel](https://vercel.com/new).
2. Tambahkan Environment Variable **`TMDB_API_KEY`** (atau `TMDB_READ_ACCESS_TOKEN`).
3. Klik **Deploy** — Next.js 16 akan otomatis terdeteksi dan langsung aktif dengan HTTPS.

---

## Perintah Pengembangan

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan lokal |
| `npm run build` | Membangun bundle produksi Next.js |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run typecheck` | Validasi tipe TypeScript (`next typegen && tsc --noEmit`) |
| `npm test` | Menjalankan unit test menggunakan Vitest |

---

## Struktur Proyek

```text
├── docs/               # Spesifikasi proyek & aset tangkapan layar
├── public/             # Aset statis (logo Temuton & ikon layanan)
├── src/
│   ├── app/            # Halaman & API Route (Next.js App Router)
│   ├── components/     # Komponen UI (beranda, detail, hero, pemutar, menu)
│   └── lib/            # Integrasi TMDB, utilitas GSAP, media & autentikasi
├── supabase/           # Skema migrasi SQL untuk panel admin (opsional)
└── tests/              # Pengujian otomatis (Vitest)
```

---

## Catatan & Atribusi

- Proyek ini menggunakan **TMDB API**, namun tidak didukung atau disertifikasi oleh TMDB.
- Data ketersediaan layanan streaming berasal dari **JustWatch** melalui TMDB.
- Temuton tidak menyimpan berkas video pihak ketiga di servernya; seluruh hak cipta konten dimiliki oleh masing-masing pemilik resmi.
