-- ============================================================
-- SIPUS — Migration 13: app_settings & Pengaturan Sistem
-- Jalankan setelah 12_reports_functions.sql
-- ============================================================

-- ============================================================
-- TABEL: app_settings (key-value store untuk konfigurasi)
-- ============================================================
CREATE TABLE IF NOT EXISTS app_settings (
  setting_key   VARCHAR(100) PRIMARY KEY,
  setting_value TEXT         NOT NULL DEFAULT '',
  description   TEXT,
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_by    UUID         REFERENCES auth.users(id) ON DELETE SET NULL
);

COMMENT ON TABLE app_settings IS 'Konfigurasi aplikasi — key-value store yang dapat diubah via UI admin';
COMMENT ON COLUMN app_settings.setting_key   IS 'Kunci unik untuk pengaturan (snake_case)';
COMMENT ON COLUMN app_settings.setting_value IS 'Nilai pengaturan disimpan sebagai teks, di-cast sesuai kebutuhan';
COMMENT ON COLUMN app_settings.updated_by    IS 'UUID admin yang terakhir mengubah pengaturan ini';

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_app_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_app_settings_updated_at ON app_settings;
CREATE TRIGGER set_app_settings_updated_at
  BEFORE UPDATE ON app_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_app_settings_updated_at();

-- ============================================================
-- RLS — app_settings
-- ============================================================
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Semua user terautentikasi bisa membaca (untuk FINE_SETTINGS runtime)
DROP POLICY IF EXISTS "settings_read_authenticated" ON app_settings;
CREATE POLICY "settings_read_authenticated"
  ON app_settings FOR SELECT
  TO authenticated
  USING (true);

-- Hanya admin yang bisa mengubah
DROP POLICY IF EXISTS "settings_write_admin" ON app_settings;
CREATE POLICY "settings_write_admin"
  ON app_settings FOR ALL
  TO authenticated
  USING    (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- ============================================================
-- SEED: Nilai default app_settings
-- ============================================================
INSERT INTO app_settings (setting_key, setting_value, description) VALUES

  -- Informasi Perpustakaan
  ('library_name',        'Perpustakaan SIPUS',              'Nama resmi perpustakaan'),
  ('library_address',     'Jl. Pendidikan No. 1, Kota',      'Alamat lengkap perpustakaan'),
  ('library_phone',       '(021) 1234-5678',                 'Nomor telepon perpustakaan'),
  ('library_email',       'perpustakaan@sipus.ac.id',        'Email perpustakaan'),
  ('library_logo_url',    '',                                 'URL logo perpustakaan'),
  ('library_website',     '',                                 'Website perpustakaan'),
  ('library_description', 'Perpustakaan digital modern untuk mendukung kegiatan akademik dan literasi masyarakat.', 'Deskripsi singkat perpustakaan'),

  -- Jam Operasional
  ('open_monday',    'true',  'Buka hari Senin'),
  ('open_tuesday',   'true',  'Buka hari Selasa'),
  ('open_wednesday', 'true',  'Buka hari Rabu'),
  ('open_thursday',  'true',  'Buka hari Kamis'),
  ('open_friday',    'true',  'Buka hari Jumat'),
  ('open_saturday',  'true',  'Buka hari Sabtu'),
  ('open_sunday',    'false', 'Buka hari Minggu'),
  ('open_time',      '08:00', 'Jam buka'),
  ('close_time',     '17:00', 'Jam tutup'),
  ('saturday_open_time',  '09:00', 'Jam buka Sabtu'),
  ('saturday_close_time', '14:00', 'Jam tutup Sabtu'),

  -- Aturan Peminjaman
  ('loan_duration_days',       '7',    'Durasi pinjam default (hari)'),
  ('max_books_per_member',     '3',    'Maksimal buku dipinjam per anggota'),
  ('fine_per_day',             '1000', 'Tarif denda per hari (Rupiah)'),
  ('max_fine_amount',          '50000','Maksimal denda total (Rupiah)'),
  ('reservation_expire_days',  '3',    'Durasi reservasi sebelum expired (hari)'),

  -- Lain-lain
  ('auto_suspend_on_max_fine', 'true', 'Suspend anggota otomatis jika denda mencapai maksimum')

ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================
-- RLS TAMBAHAN — book_categories (jika belum ada)
-- ============================================================
ALTER TABLE book_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_read_all"    ON book_categories;
DROP POLICY IF EXISTS "categories_write_staff" ON book_categories;

CREATE POLICY "categories_read_all"
  ON book_categories FOR SELECT
  USING (true);

CREATE POLICY "categories_write_staff"
  ON book_categories FOR ALL
  TO authenticated
  USING    (get_user_role() IN ('admin', 'librarian'))
  WITH CHECK (get_user_role() IN ('admin', 'librarian'));

-- ============================================================
-- FUNGSI HELPER: get_setting(key)
-- Dapat dipanggil dari SQL / RPC
-- ============================================================
CREATE OR REPLACE FUNCTION get_setting(p_key VARCHAR)
RETURNS TEXT
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT setting_value FROM app_settings WHERE setting_key = p_key LIMIT 1;
$$;

-- ============================================================
-- VIEW: system_users — daftar semua user admin & librarian
-- Dipakai di tab Manajemen User
-- ============================================================
CREATE OR REPLACE VIEW system_users AS
SELECT
  u.id,
  u.email,
  u.raw_user_meta_data->>'role'      AS role,
  u.raw_user_meta_data->>'name'      AS name,
  u.created_at,
  u.last_sign_in_at,
  u.email_confirmed_at
FROM auth.users u
WHERE u.raw_user_meta_data->>'role' IN ('admin', 'librarian');

COMMENT ON VIEW system_users IS 'Daftar user sistem (admin & librarian) — hanya dibaca admin';

-- Akses ke view hanya untuk admin
REVOKE ALL ON system_users FROM anon, authenticated;
GRANT SELECT ON system_users TO authenticated;
