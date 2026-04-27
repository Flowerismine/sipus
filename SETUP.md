# 🚀 Panduan Setup SIPUS

Ikuti langkah-langkah berikut secara berurutan untuk menjalankan SIPUS di mesin lokal Anda.

---

## Prasyarat

| Tool | Versi minimal |
|------|--------------|
| Node.js | v18.17+ |
| npm | v9+ |
| Git | v2+ |
| Akun Supabase | Free tier cukup |

---

## Langkah 1 — Buat Project Supabase

1. Buka [app.supabase.com](https://app.supabase.com) → **New project**
2. Isi:
   - **Name**: `sipus`
   - **Database password**: buat password kuat, simpan baik-baik
   - **Region**: pilih yang terdekat (misal `Southeast Asia (Singapore)`)
3. Tunggu ~2 menit hingga project selesai dibuat
4. Catat nilai berikut dari **Settings → API**:
   - `Project URL`
   - `anon public` key
   - `service_role` key *(jangan share ke publik!)*

---

## Langkah 2 — Jalankan SQL di Supabase

Buka **SQL Editor** di Supabase Dashboard, lalu jalankan file-file berikut **secara berurutan**:

```
supabase/01_schema.sql    ← Tabel, trigger, RLS, views
supabase/02_seed.sql      ← Data contoh (buku, anggota)
supabase/03_storage.sql   ← Storage bucket
supabase/04_functions.sql ← Stored procedures & RPC
supabase/05_realtime.sql  ← Aktifkan realtime (opsional)
supabase/06_admin_user.sql ← Cara buat user admin
```

> Cara: Buka setiap file → **copy seluruh isi** → paste di SQL Editor → klik **Run**

---

## Langkah 3 — Setup Storage Bucket

Di Supabase Dashboard → **Storage**:

1. Klik **New bucket**
2. Nama: `book-covers`
3. Centang **Public bucket**: ✅
4. **Allowed MIME types**: `image/jpeg, image/png, image/webp`
5. **Max file size**: `5 MB`
6. Klik **Save**

> Atau jalankan `supabase/03_storage.sql` — sudah otomatis membuat bucket.

---

## Langkah 4 — Clone & Install

```bash
# Jika menggunakan create-next-app baru:
npx create-next-app@latest sipus \
  --app \
  --no-typescript \
  --tailwind \
  --no-src-dir \
  --no-import-alias \
  --eslint

cd sipus

# Install semua dependencies
npm install \
  @supabase/supabase-js \
  @supabase/auth-helpers-nextjs \
  lucide-react \
  date-fns \
  clsx \
  tailwind-merge \
  react-hot-toast \
  @tanstack/react-query \
  @tanstack/react-table \
  recharts \
  react-hook-form \
  zod \
  @hookform/resolvers \
  next-themes
```

---

## Langkah 5 — Konfigurasi Environment

Buat file `.env.local` di root project:

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://XXXXXXXXXXXX.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

NEXT_PUBLIC_APP_NAME=SIPUS
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_FINE_PER_DAY=1000
NEXT_PUBLIC_MAX_LOAN_DAYS=7
NEXT_PUBLIC_MAX_ACTIVE_LOANS=3
NEXT_PUBLIC_RESERVATION_EXPIRE_DAYS=3
```

> Ganti nilai `XXXXXXXXXXXX` dan key dengan milik Anda dari Langkah 1.

---

## Langkah 6 — Salin File SIPUS

Salin semua file dari folder ini ke project Next.js Anda:

```bash
# Contoh jika project ada di ../sipus-app
cp -r app/       ../sipus-app/app/
cp -r components/ ../sipus-app/components/
cp -r hooks/      ../sipus-app/hooks/
cp -r lib/        ../sipus-app/lib/
cp -r types/      ../sipus-app/types/
cp    middleware.js      ../sipus-app/
cp    tailwind.config.js ../sipus-app/
cp    next.config.js     ../sipus-app/
cp    jsconfig.json      ../sipus-app/
```

---

## Langkah 7 — Buat Akun Admin

Di Supabase Dashboard → **Authentication → Users → Add user**:

1. Isi email dan password admin
2. Klik **Create user**
3. Jalankan SQL berikut untuk set role admin:

```sql
UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data ||
  '{"role": "admin", "name": "Admin SIPUS"}'::jsonb
WHERE email = 'admin@email-anda.com';
```

---

## Langkah 8 — Setup Modul Laporan (SQL Opsional)

Modul laporan sudah aktif tanpa SQL tambahan. Untuk performa optimal pada data besar,
jalankan fungsi helper SQL:

```sql
-- Di Supabase SQL Editor:
-- Salin & jalankan isi file: supabase/12_reports_functions.sql
```

**Fitur yang tersedia di `/admin/reports`:**
- Pilih periode: Minggu Ini / Bulan Ini / Tahun Ini / Custom Range
- 4 KPI card: total peminjaman, tepat waktu, terlambat, denda terkumpul
- Line chart: peminjaman per hari (7 / 30 hari)
- Bar chart: top 10 buku terpopuler
- Pie chart: distribusi per kategori
- Bar chart stacked: denda per bulan
- Tabel detail: buku populer, anggota aktif, overdue, buku tak pernah dipinjam
- Export CSV sesuai periode yang dipilih
- Print-friendly view

---

## Langkah 8 — Jalankan Dev Server

```bash
npm run dev
```

Buka browser: **http://localhost:3000**

Login dengan akun admin yang dibuat di Langkah 7. 🎉

---

## Struktur Akun

| Role | Akses |
|------|-------|
| `admin` | Semua fitur + hapus data + laporan |
| `librarian` | Kelola buku, anggota, pinjam, denda |
| `member` | Lihat katalog, reservasi, data sendiri |

Ubah role user via SQL:
```sql
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(raw_user_meta_data, '{role}', '"librarian"')
WHERE email = 'pustakawan@email.com';
```

---

## Deploy ke Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables di Vercel Dashboard:
# Settings → Environment Variables → tambahkan semua dari .env.local
```

Atau connect GitHub repo di [vercel.com](https://vercel.com) dan set env variables via dashboard.

---

## Troubleshooting

| Masalah | Solusi |
|---------|--------|
| `Cannot find module '@/lib/supabase'` | Pastikan `jsconfig.json` ada dan `baseUrl: "."` |
| `RLS policy error` | Jalankan ulang `01_schema.sql` bagian RLS |
| `Stok tidak berkurang` | Cek trigger `manage_book_stock` di Supabase |
| `Storage upload gagal` | Pastikan bucket `book-covers` sudah dibuat & public |
| `Login terus redirect` | Hapus cookies browser / buka incognito |
| Build error `cookies()` | Pastikan pakai `@supabase/auth-helpers-nextjs` v0.10+ |

---

*SIPUS v1.0.0 — Panduan Setup*
