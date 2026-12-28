# Spesifikasi Temuton

Website streaming film responsif, siap produksi. Seluruh teks antarmuka berbahasa Indonesia.
Katalog dari TMDB. Video penuh hanya diputar bila izinnya tercatat; judul lain diarahkan ke
layanan legal di Indonesia atau ke trailer.

**Cara kerja:** kerjakan per tahap, berhenti setelah tiap tahap, jelaskan hasil dan cara
mengujinya, lalu tunggu persetujuan sebelum lanjut.

1. Fondasi, desain, setup GSAP, data TMDB
2. Beranda, tab, rak, menu, beserta animasinya
3. Jelajah, pencarian, detail, tombol utama, My List
4. Admin, izin, pemutar
5. Laporan hak cipta, Tentang, pengujian

**Jangan dikerjakan (tahap 2 produk):** lanjut menonton dan garis progres, PWA, akun pengguna,
rekomendasi "Untukmu", bagikan judul. Jangan buat tombol, rak, tabel, atau placeholder-nya.

## Desain
Sinematik, gelap, minimal, seperti antarmuka TV; gambar film mendominasi.
- Latar #0B1218, tint hero #16262E, tombol sekunder putih 14%, item aktif putih 20%
- Teks #FFFFFF / #B4BEC5; aksen #1FB6E0 hanya untuk peringkat, ikon centang, status
- Revisi (permintaan pemilik, 27 Des 2026): tab "Gratis di sini" dihapus; footer memantul; animasi filter Flip
- Revisi (permintaan pemilik, 27 Des 2026): rak Top 10 model accordion (nomor 1 terbuka lebar); lebar kartunya dianimasikan, pengecualian dari aturan transform/opacity
- Revisi (permintaan pemilik, 27 Des 2026): pergantian backdrop hero memakai efek cairan (WebGL); crossfade tetap dipakai pada reduced motion
- Revisi (permintaan pemilik, 27 Des 2026): palet hitam, putih #FEFFFC, kuning #D0FF00, ungu #8116E0; nilai terbaru ada di src/app/globals.css
- Badge usia: teks #E8C79A di latar gelap transparan
- Inter. Judul hero 56-64px atau logo judul; deskripsi 18px maks 2 baris; judul rak 20px
  semibold; tab dan tombol 16px semibold
- Desktop (1440px): menu samping tetap 88px, ikon garis 22px, melebar ke 220px saat hover/fokus;
  hero 85vh, teks mulai 108px dari kiri, lebar maks 580px, visual di kanan; tab penyaring di
  tengah bawah hero, rak pertama mengintip; kartu 288x162, radius 8, jarak 24
- Tablet 768-1023: menu 72px, hero 70vh, kartu 220px
- Ponsel <768: menu jadi bilah bawah, visual hero di atas teks, tombol utama selebar layar,
  kartu 160px

## Animasi (GSAP)
Halus, sinematik, tidak memantul. Ease power3.out, durasi 0,2-0,9 detik.
- Hero masuk: backdrop fade + scale 1.08→1 (0,9 dtk), lalu label, judul, deskripsi, tombol naik
  24px bergantian (stagger 0,08)
- Ganti film hero: satu timeline; teks lama keluar 0,3, backdrop crossfade 0,8, teks baru masuk.
  Hitungan 8 detik dikendalikan GSAP (bisa dijeda/dilanjutkan)
- Indikator hero: 5 garis kecil, garis aktif terisi 8 detik
- Rak: kartu fade + naik 32px, stagger 0,05, sekali saja (ScrollTrigger.batch)
- Tab: latar aktif bergeser (Flip, 0,35); isi rak ganti dengan fade singkat
- Kartu hover/fokus: scale 1.06, info muncul, 0,2
- Menu samping: 88→220px, label muncul bergantian, 0,3
- Panel "Lihat layanan": dari kanan (desktop), dari bawah (ponsel)
- Detail: parallax ringan backdrop (scrub), desktop saja
- Episode: Flip saat urutan dibalik atau tampilan ringkas

Aturan: useGSAP dengan scope di Client Component; plugin didaftarkan sekali; hanya transform dan
opacity (kecuali lebar menu samping, melayang agar tidak menggeser konten); konten terlihat bila
JS gagal; gsap.matchMedia() untuk desktop/ponsel/reduced-motion; ScrollTrigger.refresh() setelah
tinggi halaman berubah; geser rak pakai scroll bawaan + CSS scroll snap; jangan animasikan atau
tutupi pemutar YouTube; admin dan kontrol pemutar hanya fade singkat.

## Fitur
1. **Beranda**: hero 5 film, ganti tiap 8 dtk dengan crossfade. Trailer latar mulai tanpa suara;
   tombol suara dan jeda. Pergantian berhenti saat dijeda, suara nyala, atau tab tidak aktif.
   Trailer YouTube: utuh di area kanan, min 480x270, tanpa teks/gradien/tombol di atasnya; ponsel:
   selebar layar di atas teks, 16:9, tinggi min 200. Trailer berizin yang dihosting sendiri boleh
   selebar hero dengan gradien. Tanpa trailer / autoplay diblokir: gambar backdrop.
2. **Tab**: Semua, Film, Serial, Gratis di sini (hanya judul berizin putar aktif)
3. **Rak**: Top 10, Pilih layanan, Bisa ditonton di sini, Film Indonesia, Anime, K-Drama, Trending
   (tab Film/Serial). Top 10 pakai popularitas TMDB, jangan disebut peringkat penonton Indonesia.
   Pilih layanan: logo layanan, klik membuka Jelajah terfilter. Rak kosong disembunyikan.
4. **Menu**: Cari, Beranda, Film, Serial, Kategori, My List
5. **Jelajah**: urut Populer, Terbaru, Rating tertinggi (dengan minimal jumlah suara); filter genre,
   tahun, negara, layanan; filter disimpan di URL; tombol hapus filter
6. **Pencarian**: film, serial, pemeran; saran otomatis debounce 300ms; hasil per jenis, navigasi
   keyboard
7. **Detail film**: trailer, sinopsis, rating, durasi, genre, pemeran, judul serupa
8. **Detail serial**: seperti film + pilih musim, cari episode, balik urutan, tampilan ringkas
9. **Tombol utama** (ditentukan di server, aturan sama di hero, kartu, detail; pakai yang pertama
   cocok): izin putar aktif dan video siap → "Tonton sekarang"; ada di layanan legal Indonesia →
   "Lihat layanan" (panel: logo, langganan/sewa/beli, tautan, atribusi JustWatch); selain itu →
   "Tonton trailer"; tanpa trailer → tombol nonaktif "Belum tersedia"
10. **Belum rilis**: label "Segera" + tanggal rilis; utamakan tanggal Indonesia
11. **My List**: tanpa akun, localStorage, beri keterangan hanya ada di perangkat ini
12. **Pemutar**: putar, jeda, geser, volume, kualitas, subtitle, layar penuh. Spasi; kiri/kanan
    10 dtk; atas/bawah volume; M; F; C. HLS, subtitle WebVTT, URL bertanda tangan berbatas waktu.
    Server menolak bila izin tidak aktif.
13. **Admin** (wajib login): unggah video, subtitle, bukti izin; data izin (pemegang hak,
    nomor/dokumen, wilayah, mulai, berakhir); status Draf, Diproses, Siap, Terbit, Diturunkan;
    tombol terbit terkunci tanpa bukti izin, validasi juga di server dan database; video otomatis
    turun saat izin berakhir; catat semua tindakan admin; bukti izin privat
14. **Laporan hak cipta**: formulir publik (nama, email, judul/URL, bukti kepemilikan, pernyataan),
    anti-spam, nomor laporan; admin melihat antrean dan bisa menurunkan video dengan satu tindakan
    yang langsung menghentikan pemutaran
15. **Tentang**: atribusi dan logo TMDB, atribusi JustWatch, privasi, kontak, dan teks "This
    product uses the TMDB API but is not endorsed or certified by TMDB."

## Teknis
Next.js App Router, TypeScript, Tailwind, GSAP (gsap, @gsap/react), Lucide, hls.js. Tanpa Framer
Motion atau library animasi lain. Supabase untuk database, login admin, dokumen izin. Penyimpanan
video dan transcoding HLS lewat adapter. TMDB dari server saja, id-ID (cadangan en-US), region dan
watch_region ID, di-cache. API key di env; sertakan .env.example.

## Kualitas
Setiap halaman punya keadaan memuat, kosong, gagal. WCAG AA, navigasi keyboard penuh, fokus
terlihat, aria-label pada ikon. Reduced motion: matikan pergantian hero, trailer otomatis,
parallax, stagger; ganti fade maks 0,2 dtk. LCP < 2,5 dtk di ponsel.

## Larangan
Jangan mengambil/menyematkan video dari situs bajakan. Jangan meniru logo, nama, atau aset merek
layanan streaming lain sebagai identitas; logo layanan hanya untuk menunjukkan ketersediaan.

> Revisi 2026-12-28: logo footer memakai mask conic-gradient beranimasi pada lengkungnya (pengecualian dari aturan hanya transform/opacity).
