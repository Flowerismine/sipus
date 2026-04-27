# 📚 SIPUS OPAC — Panduan Integrasi

Dokumen ini menjelaskan cara mengintegrasikan halaman OPAC publik ke project SIPUS yang sudah ada.

---

## File yang Ditambahkan

```
app/
├── (public)/
│   ├── layout.jsx          ← Layout publik (Navbar + Footer)
│   ├── page.jsx            ← Halaman OPAC Home/Landing
│   └── catalog/
│       ├── page.jsx        ← Katalog lengkap dengan filter
│       └── [id]/
│           └── page.jsx    ← Detail buku

middleware.js               ← Updated: izinkan route publik /catalog/*
supabase/
└── 09_opac_public_access.sql  ← RLS policies untuk akses publik
```

---

## Langkah Integrasi

### 1. Hapus (atau replace) `app/page.js`

File `app/page.js` yang lama redirect ke `/login`. Ini konflik dengan `app/(public)/page.jsx`.

**Opsi A — Hapus** (Recommended):
```bash
rm app/page.js
```
Setelah dihapus, `app/(public)/page.jsx` otomatis menjadi homepage (`/`).

**Opsi B — Jadikan Redirect ke Catalog**:
Ganti isi `app/page.js` dengan konten yang disertakan.

---

### 2. Copy file ke project

```bash
# Dari folder output, copy semua ke root project sipus-final/
cp -r app/\(public\) /path/to/sipus-final/app/
cp middleware.js /path/to/sipus-final/middleware.js
```

---

### 3. Jalankan SQL Migration

Di Supabase SQL Editor, jalankan:
```
supabase/09_opac_public_access.sql
```

Ini menambahkan RLS policy agar:
- Buku & kategori bisa dibaca tanpa login (anon)
- Reservasi hanya bisa dibuat oleh member yang login

---

### 4. Verifikasi Dependensi

Pastikan package berikut sudah terinstall (seharusnya sudah ada):

```bash
# Semua sudah digunakan di project ini:
# - @supabase/auth-helpers-nextjs
# - lucide-react
# - react-hot-toast
# - next/navigation (built-in Next.js 14)
```

---

## Fitur per Halaman

### 🏠 `/` — OPAC Home (`app/(public)/page.jsx`)
- ✅ Hero section dengan search bar besar
- ✅ 3 statistik: buku tersedia, total judul, anggota aktif
- ✅ 8 buku terbaru (grid dengan cover, status badge)
- ✅ 8 kategori populer (diurutkan berdasarkan jumlah buku)
- ✅ CTA section (daftar / jelajahi katalog)
- ✅ Quick search ke kategori populer
- ✅ Skeleton loading

### 📖 `/catalog` — Katalog Lengkap (`app/(public)/catalog/page.jsx`)
- ✅ Search real-time (debounced 350ms) — judul, pengarang, ISBN
- ✅ Filter sidebar: kategori, tahun terbit, hanya yang tersedia
- ✅ Active filter tags (bisa dihapus satu per satu)
- ✅ Grid/List toggle view
- ✅ Card grid: cover, judul, pengarang, kategori, status badge
- ✅ List view: thumbnail + info detail + stok tersedia/total
- ✅ Pagination dengan ellipsis
- ✅ Mobile filter drawer
- ✅ Reset pencarian

### 📚 `/catalog/[id]` — Detail Buku (`app/(public)/catalog/[id]/page.jsx`)
- ✅ Cover buku (dengan placeholder gradient jika tidak ada)
- ✅ Info lengkap: judul, pengarang, penerbit, tahun, ISBN, kategori
- ✅ Status ketersediaan real-time (Tersedia/Habis)
- ✅ Lokasi rak (badge amber)
- ✅ Stok display dengan progress bar
- ✅ Estimasi tanggal kembali (jika habis dipinjam)
- ✅ **Reservasi**: 
  - Belum login → tombol "Login untuk Reservasi" (redirect ke login)
  - Sudah login → tombol "Reservasi Buku" (langsung buat reservasi)
  - Sudah reservasi → tampil status reservasi
- ✅ Salin ISBN ke clipboard
- ✅ Buku lain dari pengarang yang sama (4 buku)
- ✅ Breadcrumb navigation

### 🔝 Navigasi Publik (`app/(public)/layout.jsx`)
- ✅ Sticky navbar: Logo | Beranda | Katalog | Masuk | Daftar
- ✅ Jika sudah login: tampil tombol Dashboard + Keluar
- ✅ Dashboard link menyesuaikan role (admin/member)
- ✅ Mobile hamburger menu
- ✅ Footer dengan link navigasi dan info perpustakaan

---

## Middleware Update

Route berikut sekarang **publik** (tanpa login):
```
/
/catalog
/catalog/[id]
```

User yang sudah login tetap bisa akses halaman ini. Middleware tidak lagi redirect `/` ke `/login`.

---

## Catatan Database

Kolom yang digunakan dari tabel `books`:
- `id`, `title`, `author`, `publisher`, `year`, `isbn`
- `cover_url`, `stock`, `total_stock`, `rack_location`
- `description`, `category_id`

Kolom yang digunakan dari `book_categories`:
- `id`, `name`

Untuk fitur reservasi, digunakan tabel `reservations`:
- `id`, `book_id`, `member_id`, `status`, `notes`, `expires_at`

---

## Troubleshooting

**Masalah**: Buku tidak muncul di OPAC
→ Pastikan RLS policy `books_public_select` sudah dijalankan

**Masalah**: Error 403 saat fetch buku  
→ Cek Supabase anon key di `.env.local`

**Masalah**: Reservasi gagal
→ Pastikan user sudah ada di tabel `members` (user_id = auth.uid())

**Masalah**: Layout konflik dengan admin
→ Route group `(public)` dan `(dashboard)` sudah terpisah, tidak ada konflik
