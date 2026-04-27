# ✅ SIPUS Deploy Checklist

Checklist sebelum go-live ke production.

---

## 🗄️ Database (Supabase)

- [ ] Semua 13 file SQL sudah dijalankan berurutan
- [ ] Tabel `books`, `members`, `loans`, `fines`, `reservations`, `app_settings` ada
- [ ] RLS aktif di semua tabel
- [ ] Storage bucket `covers` sudah dibuat
- [ ] Akun admin sudah dibuat (`06_admin_user.sql`)
- [ ] **Site URL** di Supabase Auth sudah diupdate ke domain production

---

## 🔐 Environment Variables (Vercel)

- [ ] `NEXT_PUBLIC_SUPABASE_URL` ✓
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` ✓
- [ ] `SUPABASE_SERVICE_ROLE_KEY` ✓ (Production only)
- [ ] `NEXT_PUBLIC_APP_URL` → URL production kamu
- [ ] `CRON_SECRET` → Random string 32 karakter

---

## ⚙️ Konfigurasi Awal (setelah deploy)

- [ ] Login sebagai admin
- [ ] Buka **Pengaturan → Perpustakaan** → isi nama, alamat, kontak asli
- [ ] Buka **Pengaturan → Aturan Peminjaman** → sesuaikan tarif denda, durasi pinjam
- [ ] Ganti password admin default
- [ ] Tambah akun librarian jika diperlukan
- [ ] Tambah kategori buku yang relevan
- [ ] Import data buku awal

---

## 🧪 Testing Fungsional

- [ ] Registrasi member baru berhasil
- [ ] Login admin, librarian, member masing-masing redirect ke halaman yang benar
- [ ] Tambah buku + upload cover berhasil
- [ ] Proses peminjaman: pilih anggota → pilih buku → konfirmasi
- [ ] Proses pengembalian: cari anggota → return → denda terhitung
- [ ] Pembayaran denda → status anggota berubah aktif
- [ ] Reservasi buku yang habis stok
- [ ] Laporan & chart tampil dengan data
- [ ] OPAC publik bisa diakses tanpa login
- [ ] Pencarian buku di OPAC berfungsi

---

## 📱 Responsive Check

- [ ] Sidebar collapsible di mobile
- [ ] Tabel scroll horizontal di layar kecil
- [ ] Form bisa digunakan di HP
- [ ] OPAC publik nyaman di mobile

---

## 🔒 Security Check

- [ ] Route `/admin/*` tidak bisa diakses member
- [ ] Route `/member/*` tidak bisa diakses tanpa login
- [ ] `/api/cron/*` return 401 tanpa CRON_SECRET
- [ ] `.env.local` tidak ada di repository Git

---

*SIPUS v1.0.0 — ctrlweb.js*
