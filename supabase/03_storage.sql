-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- SQL Storage Setup
-- ============================================================
-- Jalankan SETELAH 01_schema.sql
-- Mengatur Supabase Storage untuk upload sampul buku
-- ============================================================


-- ============================================================
-- BUAT STORAGE BUCKET
-- ============================================================
-- Catatan: Bucket juga bisa dibuat via Supabase Dashboard →
-- Storage → New Bucket. SQL di bawah adalah alternatifnya.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'book-covers',
  'book-covers',
  true,                            -- Public: siapapun bisa baca
  5242880,                         -- Max 5 MB per file
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;


-- ============================================================
-- STORAGE POLICIES: book-covers bucket
-- ============================================================

-- 1. Siapapun bisa membaca/melihat gambar sampul (public read)
DROP POLICY IF EXISTS "covers_public_read" ON storage.objects;
CREATE POLICY "covers_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'book-covers');

-- 2. Hanya admin/pustakawan yang bisa upload
DROP POLICY IF EXISTS "covers_staff_upload" ON storage.objects;
CREATE POLICY "covers_staff_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'book-covers'
    AND auth.role() = 'authenticated'
    AND (
      (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid())
      IN ('admin', 'librarian')
    )
  );

-- 3. Hanya admin/pustakawan yang bisa update (replace)
DROP POLICY IF EXISTS "covers_staff_update" ON storage.objects;
CREATE POLICY "covers_staff_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'book-covers'
    AND auth.role() = 'authenticated'
    AND (
      (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid())
      IN ('admin', 'librarian')
    )
  );

-- 4. Hanya admin yang bisa menghapus gambar
DROP POLICY IF EXISTS "covers_admin_delete" ON storage.objects;
CREATE POLICY "covers_admin_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'book-covers'
    AND auth.role() = 'authenticated'
    AND (
      (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid())
      = 'admin'
    )
  );


-- ============================================================
-- BUCKET TAMBAHAN: member-photos (opsional)
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'member-photos',
  'member-photos',
  false,                           -- Private: hanya user terkait yg bisa baca
  2097152,                         -- Max 2 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Anggota bisa lihat foto sendiri, staff bisa lihat semua
DROP POLICY IF EXISTS "photos_member_read" ON storage.objects;
CREATE POLICY "photos_member_read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'member-photos'
    AND auth.role() = 'authenticated'
    AND (
      -- nama file format: {user_id}-{timestamp}.ext
      name LIKE auth.uid()::text || '%'
      OR (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid())
         IN ('admin', 'librarian')
    )
  );

DROP POLICY IF EXISTS "photos_member_upload" ON storage.objects;
CREATE POLICY "photos_member_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'member-photos'
    AND auth.role() = 'authenticated'
    AND name LIKE auth.uid()::text || '%'
  );

DROP POLICY IF EXISTS "photos_member_delete" ON storage.objects;
CREATE POLICY "photos_member_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'member-photos'
    AND auth.role() = 'authenticated'
    AND (
      name LIKE auth.uid()::text || '%'
      OR (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'admin'
    )
  );


-- ============================================================
-- VERIFIKASI
-- ============================================================
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Storage setup selesai!';
  RAISE NOTICE 'Bucket: book-covers (public)';
  RAISE NOTICE 'Bucket: member-photos (private)';
  RAISE NOTICE '========================================';
END $$;
