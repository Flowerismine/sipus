-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- 07_auth_rls.sql — Kebijakan RLS & helper fungsi autentikasi
-- ============================================================
-- Jalankan SETELAH 01_schema.sql
-- Berisi:
--   1. Fungsi helper role (refresh/perbaikan)
--   2. Tabel users (profil publik, mirror auth.users)
--   3. Trigger auto-create profil saat signup
--   4. RLS policies lengkap per tabel
-- ============================================================


-- ============================================================
-- 1. FUNGSI HELPER ROLE
-- ============================================================

-- Ambil role user dari user_metadata JWT atau langsung dari auth.users
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    -- Prioritas 1: dari JWT claims (lebih cepat)
    current_setting('request.jwt.claims', true)::json->>'role',
    -- Prioritas 2: dari raw_user_meta_data
    (SELECT raw_user_meta_data->>'role'
     FROM auth.users
     WHERE id = auth.uid()
     LIMIT 1)
  );
$$;

-- Check apakah user adalah admin atau librarian (staff)
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT get_user_role() IN ('admin', 'librarian');
$$;

-- Check apakah user adalah admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT get_user_role() = 'admin';
$$;

-- Ambil member_id untuk user yang sedang login
CREATE OR REPLACE FUNCTION get_member_id_for_user()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Alias lama agar tidak breaking (tetap ada is_admin_or_librarian)
CREATE OR REPLACE FUNCTION is_admin_or_librarian()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT is_staff();
$$;


-- ============================================================
-- 2. TABEL USER_PROFILES (opsional — profil publik)
-- Mirror dari auth.users untuk diakses lebih mudah via RLS
-- ============================================================

CREATE TABLE IF NOT EXISTS user_profiles (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email        TEXT NOT NULL,
  name         TEXT,
  role         TEXT NOT NULL DEFAULT 'member'
               CHECK (role IN ('admin', 'librarian', 'member')),
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE user_profiles IS
  'Profil publik user — disinkronkan otomatis dari auth.users via trigger';

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Policies user_profiles
DROP POLICY IF EXISTS "profiles_self_read"    ON user_profiles;
DROP POLICY IF EXISTS "profiles_staff_read"   ON user_profiles;
DROP POLICY IF EXISTS "profiles_self_update"  ON user_profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON user_profiles;

-- User bisa baca profilnya sendiri
CREATE POLICY "profiles_self_read"
  ON user_profiles FOR SELECT
  USING (id = auth.uid() OR is_staff());

-- User bisa update profilnya sendiri (kecuali role)
CREATE POLICY "profiles_self_update"
  ON user_profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM user_profiles WHERE id = auth.uid())
  );

-- Admin bisa update semua profil termasuk role
CREATE POLICY "profiles_admin_update"
  ON user_profiles FOR UPDATE
  USING (is_admin());

-- Admin bisa hapus profil
CREATE POLICY "profiles_admin_delete"
  ON user_profiles FOR DELETE
  USING (is_admin());


-- ============================================================
-- 3. TRIGGER: Auto-create profil saat user signup
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'member')
  )
  ON CONFLICT (id) DO UPDATE SET
    email      = EXCLUDED.email,
    name       = COALESCE(EXCLUDED.name, user_profiles.name),
    role       = COALESCE(EXCLUDED.role, user_profiles.role),
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- ============================================================
-- 4. TRIGGER: Sinkronisasi jika user_metadata berubah
-- (misal admin update role dari dashboard)
-- ============================================================

CREATE OR REPLACE FUNCTION sync_user_profile_on_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.user_profiles
  SET
    email      = NEW.email,
    name       = COALESCE(NEW.raw_user_meta_data->>'name', name),
    role       = COALESCE(NEW.raw_user_meta_data->>'role', role),
    updated_at = NOW()
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_user_profile_on_update();


-- ============================================================
-- 5. RLS POLICIES LENGKAP (update/perbaikan dari 01_schema.sql)
-- ============================================================

-- ── book_categories ─────────────────────────────────────────
DROP POLICY IF EXISTS "categories_public_read"  ON book_categories;
DROP POLICY IF EXISTS "categories_admin_write"  ON book_categories;
DROP POLICY IF EXISTS "categories_staff_write"  ON book_categories;

CREATE POLICY "categories_public_read"
  ON book_categories FOR SELECT TO authenticated
  USING (true);  -- Semua user yang login bisa baca

CREATE POLICY "categories_staff_write"
  ON book_categories FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "categories_staff_update"
  ON book_categories FOR UPDATE TO authenticated
  USING (is_staff());

CREATE POLICY "categories_admin_delete"
  ON book_categories FOR DELETE TO authenticated
  USING (is_admin());


-- ── books ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "books_public_read"    ON books;
DROP POLICY IF EXISTS "books_staff_write"    ON books;
DROP POLICY IF EXISTS "books_staff_update"   ON books;
DROP POLICY IF EXISTS "books_admin_delete"   ON books;

CREATE POLICY "books_public_read"
  ON books FOR SELECT TO authenticated
  USING (true);  -- Semua bisa melihat katalog

CREATE POLICY "books_staff_insert"
  ON books FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "books_staff_update"
  ON books FOR UPDATE TO authenticated
  USING (is_staff());

CREATE POLICY "books_admin_delete"
  ON books FOR DELETE TO authenticated
  USING (is_admin());


-- ── members ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "members_staff_read_all" ON members;
DROP POLICY IF EXISTS "members_self_update"    ON members;
DROP POLICY IF EXISTS "members_staff_insert"   ON members;
DROP POLICY IF EXISTS "members_admin_delete"   ON members;

CREATE POLICY "members_read"
  ON members FOR SELECT TO authenticated
  USING (
    is_staff()
    OR user_id = auth.uid()  -- Anggota hanya bisa lihat data sendiri
  );

CREATE POLICY "members_self_update"
  ON members FOR UPDATE TO authenticated
  USING (is_staff() OR user_id = auth.uid())
  WITH CHECK (is_staff() OR user_id = auth.uid());

CREATE POLICY "members_insert"
  ON members FOR INSERT TO authenticated
  WITH CHECK (
    is_staff()
    OR auth.uid() IS NOT NULL  -- Anggota bisa insert dirinya sendiri saat register
  );

CREATE POLICY "members_admin_delete"
  ON members FOR DELETE TO authenticated
  USING (is_admin());


-- ── loans ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "loans_staff_read_all" ON loans;
DROP POLICY IF EXISTS "loans_staff_write"    ON loans;
DROP POLICY IF EXISTS "loans_staff_update"   ON loans;
DROP POLICY IF EXISTS "loans_admin_delete"   ON loans;

CREATE POLICY "loans_read"
  ON loans FOR SELECT TO authenticated
  USING (
    is_staff()
    OR member_id = get_member_id_for_user()  -- Anggota lihat pinjaman sendiri
  );

CREATE POLICY "loans_staff_insert"
  ON loans FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "loans_staff_update"
  ON loans FOR UPDATE TO authenticated
  USING (is_staff());

CREATE POLICY "loans_admin_delete"
  ON loans FOR DELETE TO authenticated
  USING (is_admin());


-- ── fines ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "fines_read"         ON fines;
DROP POLICY IF EXISTS "fines_staff_write"  ON fines;
DROP POLICY IF EXISTS "fines_staff_update" ON fines;
DROP POLICY IF EXISTS "fines_admin_delete" ON fines;

CREATE POLICY "fines_read"
  ON fines FOR SELECT TO authenticated
  USING (
    is_staff()
    OR member_id = get_member_id_for_user()
  );

CREATE POLICY "fines_staff_insert"
  ON fines FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "fines_staff_update"
  ON fines FOR UPDATE TO authenticated
  USING (is_staff());

CREATE POLICY "fines_admin_delete"
  ON fines FOR DELETE TO authenticated
  USING (is_admin());


-- ── reservations ─────────────────────────────────────────────
DROP POLICY IF EXISTS "reservations_staff_read_all"  ON reservations;
DROP POLICY IF EXISTS "reservations_member_insert"   ON reservations;
DROP POLICY IF EXISTS "reservations_staff_update"    ON reservations;
DROP POLICY IF EXISTS "reservations_cancel"          ON reservations;

CREATE POLICY "reservations_read"
  ON reservations FOR SELECT TO authenticated
  USING (
    is_staff()
    OR member_id = get_member_id_for_user()
  );

CREATE POLICY "reservations_insert"
  ON reservations FOR INSERT TO authenticated
  WITH CHECK (
    is_staff()
    OR member_id = get_member_id_for_user()
  );

CREATE POLICY "reservations_update"
  ON reservations FOR UPDATE TO authenticated
  USING (
    is_staff()
    OR member_id = get_member_id_for_user()
  );

CREATE POLICY "reservations_delete"
  ON reservations FOR DELETE TO authenticated
  USING (
    is_admin()
    OR member_id = get_member_id_for_user()
  );


-- ============================================================
-- 6. BACKFILL: Isi user_profiles dari auth.users yang sudah ada
-- Jalankan sekali jika sudah ada user sebelum tabel ini dibuat
-- ============================================================

INSERT INTO public.user_profiles (id, email, name, role)
SELECT
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
  COALESCE(u.raw_user_meta_data->>'role', 'member')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 7. CARA UPDATE ROLE (jalankan di SQL Editor Supabase)
-- ============================================================

-- Set role admin:
/*
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}', '"admin"'
)
WHERE email = 'admin@sipus.ac.id';
*/

-- Set role librarian (pustakawan):
/*
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}', '"librarian"'
)
WHERE email = 'pustakawan@sipus.ac.id';
*/

-- Cek semua user & role:
SELECT
  u.id,
  u.email,
  u.raw_user_meta_data->>'role'   AS role,
  u.raw_user_meta_data->>'name'   AS name,
  p.role                          AS profile_role,
  u.created_at,
  u.last_sign_in_at
FROM auth.users u
LEFT JOIN public.user_profiles p ON p.id = u.id
ORDER BY u.created_at DESC;
