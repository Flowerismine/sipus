-- ============================================================
-- supabase/09_opac_public_access.sql
-- RLS Policies untuk OPAC Publik
-- Memungkinkan akses READ tanpa autentikasi untuk:
--   - books (dengan book_categories)
--   - book_categories
-- Dan akses INSERT ke reservations untuk member yang login
-- ============================================================

-- ── 1. books: izinkan SELECT publik ────────────────────────
-- Hapus policy lama jika ada
DROP POLICY IF EXISTS "books_public_select" ON books;

CREATE POLICY "books_public_select"
  ON books
  FOR SELECT
  TO anon, authenticated        -- anon = tanpa login, authenticated = sudah login
  USING (true);                 -- semua buku bisa dibaca

-- ── 2. book_categories: izinkan SELECT publik ──────────────
DROP POLICY IF EXISTS "categories_public_select" ON book_categories;

CREATE POLICY "categories_public_select"
  ON book_categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ── 3. members: hanya bisa lihat data sendiri (authenticated) ──
-- Policy ini biasanya sudah ada, pastikan tidak bloking akses
-- ke data sendiri untuk cek member_id saat reservasi
DROP POLICY IF EXISTS "members_read_own" ON members;

CREATE POLICY "members_read_own"
  ON members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- ── 4. reservations: member bisa INSERT reservasi sendiri ──
DROP POLICY IF EXISTS "reservations_member_insert" ON reservations;

CREATE POLICY "reservations_member_insert"
  ON reservations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    member_id IN (
      SELECT id FROM members WHERE user_id = auth.uid()
    )
  );

-- Member bisa SELECT reservasi milik sendiri
DROP POLICY IF EXISTS "reservations_member_select" ON reservations;

CREATE POLICY "reservations_member_select"
  ON reservations
  FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM members WHERE user_id = auth.uid()
    )
  );

-- ── 5. loans: publik bisa lihat loans (untuk cek due_date) ─
-- Hanya kolom yang diperlukan (due_date) untuk estimasi kembali
DROP POLICY IF EXISTS "loans_public_select_duedate" ON loans;

CREATE POLICY "loans_public_select_duedate"
  ON loans
  FOR SELECT
  TO anon, authenticated
  USING (true);   -- bisa diperketat jika perlu

-- ── Catatan Keamanan ────────────────────────────────────────
-- 1. Pastikan RLS sudah di-enable untuk semua tabel:
--    ALTER TABLE books ENABLE ROW LEVEL SECURITY;
--    ALTER TABLE book_categories ENABLE ROW LEVEL SECURITY;
--    ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
--    ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
--    ALTER TABLE members ENABLE ROW LEVEL SECURITY;
--
-- 2. Policy INSERT/UPDATE/DELETE untuk books & members
--    hanya untuk authenticated staff — pastikan sudah ada
--    dari file 07_auth_rls.sql
--
-- 3. Jalankan file ini di Supabase SQL Editor
-- ============================================================
