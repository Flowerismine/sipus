-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- Cara Membuat User Admin Pertama
-- ============================================================
-- Jalankan SETELAH 01_schema.sql dan 02_seed.sql
-- ============================================================


-- ============================================================
-- OPSI 1: Buat user admin via Supabase Dashboard
-- ============================================================
-- 1. Buka: Authentication → Users → Add user
-- 2. Isi email dan password
-- 3. Setelah user terbuat, jalankan SQL di bawah untuk set role:

/*
UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin", "name": "Admin SIPUS"}'
WHERE email = 'admin@sipus.ac.id';  -- ganti dengan email Anda
*/


-- ============================================================
-- OPSI 2: Update role user yang sudah ada
-- ============================================================
-- Ubah user biasa menjadi librarian:
/*
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}',
  '"librarian"'
)
WHERE email = 'pustakawan@sipus.ac.id';
*/

-- Ubah librarian menjadi admin:
/*
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}',
  '"admin"'
)
WHERE email = 'admin@sipus.ac.id';
*/


-- ============================================================
-- OPSI 3: Buat admin via SQL (manual insert ke auth.users)
-- ⚠ GUNAKAN HANYA DI DEVELOPMENT — password di-hash Supabase
-- ============================================================
-- Gunakan Supabase Dashboard → Authentication → Add user
-- untuk membuat user dengan password yang aman.


-- ============================================================
-- CEK: Lihat semua user dan role mereka
-- ============================================================
SELECT
  id,
  email,
  raw_user_meta_data->>'role'  AS role,
  raw_user_meta_data->>'name'  AS name,
  created_at,
  last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;


-- ============================================================
-- CEK: Hubungkan user_id ke tabel members
-- (Jalankan setelah user mendaftar via aplikasi)
-- ============================================================
-- Cek anggota yang belum terhubung ke akun:
SELECT
  m.id,
  m.name,
  m.email,
  m.user_id,
  CASE WHEN m.user_id IS NULL THEN '⚠ Belum punya akun' ELSE '✓ Terhubung' END AS status_akun
FROM members m
ORDER BY m.created_at DESC;

-- Manual link member ke user yang ada:
/*
UPDATE members
SET user_id = (SELECT id FROM auth.users WHERE email = 'anggota@email.com')
WHERE email = 'anggota@email.com';
*/


-- ============================================================
-- RINGKASAN ROLE
-- ============================================================
-- admin     : Akses penuh (CRUD semua, hapus data, lihat laporan)
-- librarian : Kelola buku, anggota, peminjaman, denda, reservasi
-- member    : Lihat katalog, lihat/buat reservasi, lihat data sendiri
