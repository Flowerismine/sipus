-- ============================================================
-- SIPUS — 11_member_portal_rls.sql
-- Tambahan RLS untuk area member portal
-- Jalankan setelah 10_member_portal.sql
-- ============================================================

-- ============================================================
-- Pastikan member bisa membaca data dirinya sendiri
-- ============================================================

-- Members: baca profil sendiri
DROP POLICY IF EXISTS "member_read_own" ON members;
CREATE POLICY "member_read_own"
  ON members FOR SELECT
  USING (
    is_admin_or_librarian()
    OR user_id = auth.uid()
  );

-- Members: update kolom terbatas (phone, address)
-- Guard trigger di 10_member_portal.sql sudah menangani pembatasan kolom
DROP POLICY IF EXISTS "member_update_own" ON members;
CREATE POLICY "member_update_own"
  ON members FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- Loans: member bisa baca peminjaman dirinya
-- ============================================================
DROP POLICY IF EXISTS "loans_member_read_own" ON loans;
CREATE POLICY "loans_member_read_own"
  ON loans FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

-- ============================================================
-- Fines: member bisa baca denda dirinya
-- ============================================================
DROP POLICY IF EXISTS "fines_member_read_own" ON fines;
CREATE POLICY "fines_member_read_own"
  ON fines FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

-- ============================================================
-- Reservations: member bisa baca & cancel reservasi sendiri
-- ============================================================
DROP POLICY IF EXISTS "reservations_member_read_own" ON reservations;
CREATE POLICY "reservations_member_read_own"
  ON reservations FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "reservations_member_insert" ON reservations;
CREATE POLICY "reservations_member_insert"
  ON reservations FOR INSERT
  WITH CHECK (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "reservations_member_cancel" ON reservations;
CREATE POLICY "reservations_member_cancel"
  ON reservations FOR UPDATE
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

-- ============================================================
-- Books: semua bisa baca (OPAC publik)
-- ============================================================
DROP POLICY IF EXISTS "books_public_read" ON books;
CREATE POLICY "books_public_read"
  ON books FOR SELECT
  USING (true);

COMMENT ON POLICY "books_public_read" ON books
  IS 'Semua orang (termasuk tamu) bisa membaca data buku untuk OPAC';

-- ============================================================
-- Helper function: get_member_id_for_user
-- Pastikan fungsi ini ada (seharusnya sudah di 07_auth_rls.sql)
-- ============================================================
CREATE OR REPLACE FUNCTION get_member_id_for_user()
RETURNS UUID AS $$
  SELECT id FROM members WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION get_member_id_for_user TO authenticated;
