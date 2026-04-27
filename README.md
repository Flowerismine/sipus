# 📚 SIPUS — Sistem Informasi Perpustakaan

> Aplikasi OPAC (Online Public Access Catalog) dan manajemen perpustakaan modern berbasis web.
> Dibangun dengan **Next.js 14 App Router**, **Supabase**, dan **Tailwind CSS**.

---

## ✨ Fitur

| Modul | Deskripsi |
|---|---|
| 🔍 **OPAC Publik** | Pencarian & katalog buku tanpa login |
| 📚 **Katalog Buku** | CRUD koleksi + upload cover + manajemen stok |
| 👤 **Manajemen Anggota** | Registrasi, status, riwayat per anggota |
| 🔄 **Peminjaman** | Proses peminjaman + validasi stok & status anggota |
| 📦 **Pengembalian** | Hitung denda otomatis, kondisi buku |
| 💰 **Sistem Denda** | Denda keterlambatan/kerusakan, blokir otomatis |
| 🔁 **Reservasi** | Antrian buku, notifikasi siap diambil |
| 📊 **Laporan** | Statistik, chart, export CSV |
| ⚙️ **Pengaturan** | Konfigurasi perpustakaan, aturan pinjam, kategori |

---

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database & Auth**: Supabase (PostgreSQL + Row Level Security)
- **Styling**: Tailwind CSS
- **UI**: Lucide React, Recharts
- **Forms**: React Hook Form + Zod
- **Toast**: React Hot Toast
- **Deploy**: Vercel

---

## 🚀 Setup Lokal

### Prasyarat

| Tool | Versi |
|---|---|
| Node.js | v18.17+ |
| npm | v9+ |
| Akun Supabase | Free tier cukup |

### 1. Clone & Install

```bash
git clone https://github.com/username/sipus.git
cd sipus
npm install
```

### 2. Setup Supabase

Buka [app.supabase.com](https://app.supabase.com) → **New project** → nama `sipus`.

Buka **SQL Editor**, jalankan file berikut **berurutan**:

```
supabase/01_schema.sql
supabase/02_seed.sql
supabase/03_storage.sql
supabase/04_functions.sql
supabase/05_realtime.sql
supabase/06_admin_user.sql
supabase/07_auth_rls.sql
supabase/08_reservations_module.sql
supabase/09_opac_public_access.sql
supabase/10_member_portal.sql
supabase/11_member_portal_rls.sql
supabase/12_reports_functions.sql
supabase/13_settings.sql
```

### 3. Environment Variables

```bash
cp .env.example .env.local
```

Isi `.env.local` (nilai dari Supabase → Settings → API):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=generate-random-string-32-chars
```

### 4. Jalankan

```bash
npm run dev
# Buka http://localhost:3000
```

---

## 👥 Role & Default Login

| Role | Akses |
|---|---|
| **admin** | Semua fitur + pengaturan + manajemen user |
| **librarian** | Katalog, anggota, pinjam, kembali, denda, reservasi |
| **member** | OPAC, riwayat pinjam, reservasi pribadi |

**Login default** (setelah jalankan `06_admin_user.sql`):
```
Email    : admin@sipus.id
Password : Admin@123
```
> ⚠️ Ganti password segera setelah login pertama!

---

## 🌐 Deploy ke Vercel

### Step 1 — Push ke GitHub

```bash
git init
git add .
git commit -m "feat: SIPUS v1.0.0"
git remote add origin https://github.com/username/sipus.git
git push -u origin main
```

### Step 2 — Import di Vercel

1. Buka [vercel.com/new](https://vercel.com/new)
2. Import repository dari GitHub
3. Framework: **Next.js** (auto-detect)

### Step 3 — Set Environment Variables

Di Vercel → **Settings → Environment Variables**:

| Key | Nilai | Environment |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL Supabase | All |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key | All |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key | Production |
| `NEXT_PUBLIC_APP_URL` | `https://sipus.vercel.app` | Production |
| `CRON_SECRET` | Random 32 char string | Production |

### Step 4 — Update Supabase Auth URL

Di Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://sipus.vercel.app`
- **Redirect URLs**: `https://sipus.vercel.app/**`

### Step 5 — Deploy

Klik **Deploy** di Vercel. Cron job otomatis berjalan setiap hari jam 01:00 UTC (update status overdue).

---

## 📁 Struktur Folder

```
sipus/
├── app/
│   ├── (auth)/              # Login & Register
│   ├── (public)/            # OPAC publik
│   ├── (dashboard)/         # Dashboard admin & member
│   └── api/                 # API routes & cron
├── components/
│   ├── ui/                  # Komponen UI (EmptyState, Skeleton, DataTable, dll)
│   ├── layout/              # Sidebar, Header, DashboardShell
│   ├── books/               # Komponen buku
│   ├── loans/               # Komponen peminjaman
│   └── members/             # Komponen anggota
├── hooks/                   # Custom hooks
├── lib/
│   ├── actions/             # CRUD actions per modul
│   ├── auth.js              # Helper auth
│   ├── constants.js         # Konstanta
│   ├── queries.js           # Supabase queries
│   ├── supabase.js          # Supabase client
│   ├── utils.js             # Utilities
│   └── validations.js       # Zod schemas
├── supabase/                # SQL migrations
├── middleware.js            # Route protection
├── next.config.js           # Next.js config
├── vercel.json              # Deploy + cron config
└── .env.example             # Template env vars
```

---

## 🔧 Scripts

```bash
npm run dev        # Development
npm run build      # Build production
npm run start      # Jalankan build
npm run lint       # ESLint check
npm run lint:fix   # Auto-fix lint
npm run format     # Prettier format
```

---

## 🔐 Keamanan

- Route terlindungi via `middleware.js` (role-based)
- RLS aktif di semua tabel Supabase
- Cron endpoint dilindungi `CRON_SECRET`
- Security headers: `X-Frame-Options`, `X-Content-Type-Options`, XSS Protection
- `SUPABASE_SERVICE_ROLE_KEY` hanya digunakan server-side

---

## 🐛 Troubleshooting

| Masalah | Solusi |
|---|---|
| Build gagal di Vercel | Pastikan semua env vars sudah diset |
| Login tidak redirect | Cek `NEXT_PUBLIC_APP_URL` di env Vercel |
| Gambar tidak tampil | Cek `remotePatterns` di `next.config.js` |
| RLS error Supabase | Jalankan semua SQL berurutan, terutama `07_auth_rls.sql` |
| Cron tidak berjalan | Verifikasi `CRON_SECRET` dan `vercel.json` |
| Auth redirect loop | Update Site URL di Supabase Auth settings |

---

*SIPUS v1.0.0 — Dikembangkan oleh [ctrlweb.js](https://instagram.com/ctrlwebjs)*
