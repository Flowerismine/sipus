-- ============================================================
-- supabase/08_reservations_module.sql
-- Migration: Modul Reservasi & Notifikasi
-- Jalankan di Supabase SQL Editor
-- ============================================================

-- ── 1. Pastikan enum reservation_status_enum sudah benar ────
-- (Jika belum ada, buat. Jika sudah ada, lewati.)

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'reservation_status_enum'
  ) THEN
    CREATE TYPE reservation_status_enum AS ENUM (
      'pending', 'ready', 'fulfilled', 'cancelled', 'expired'
    );
  END IF;
END $$;

-- Tambah nilai enum jika kurang (PostgreSQL 9.1+, aman dijalankan berkali-kali)
DO $$ BEGIN ALTER TYPE reservation_status_enum ADD VALUE IF NOT EXISTS 'pending';   EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE reservation_status_enum ADD VALUE IF NOT EXISTS 'ready';     EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE reservation_status_enum ADD VALUE IF NOT EXISTS 'fulfilled'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE reservation_status_enum ADD VALUE IF NOT EXISTS 'cancelled'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE reservation_status_enum ADD VALUE IF NOT EXISTS 'expired';   EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Pastikan member_status_enum punya nilai 'blocked'
DO $$ BEGIN ALTER TYPE member_status_enum ADD VALUE IF NOT EXISTS 'blocked'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── 2. Tabel notifications ───────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id    UUID        NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  type         TEXT        NOT NULL DEFAULT 'info',
    -- 'reservation_ready' | 'reservation_expired' | 'fine_due' | 'info'
  title        TEXT,
  message      TEXT        NOT NULL,
  reference_id UUID,       -- ID reservasi / denda / pinjaman terkait
  is_read      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifications IS 'Notifikasi untuk anggota (reservasi siap, dll)';

-- Index
CREATE INDEX IF NOT EXISTS idx_notifications_member_id ON notifications(member_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read   ON notifications(is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_created   ON notifications(created_at DESC);

-- RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_member_read" ON notifications;
CREATE POLICY "notifications_member_read"
  ON notifications FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "notifications_staff_insert" ON notifications;
CREATE POLICY "notifications_staff_insert"
  ON notifications FOR INSERT
  WITH CHECK (TRUE);  -- server action pakai service role, bypass RLS

DROP POLICY IF EXISTS "notifications_member_update" ON notifications;
CREATE POLICY "notifications_member_update"
  ON notifications FOR UPDATE
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

-- ── 3. Fungsi & trigger auto queue_number ───────────────────
-- (Sudah ada di 01_schema.sql, re-create aman)

CREATE OR REPLACE FUNCTION set_reservation_queue()
RETURNS TRIGGER AS $$
DECLARE
  max_queue SMALLINT;
BEGIN
  SELECT COALESCE(MAX(queue_number), 0) INTO max_queue
  FROM reservations
  WHERE book_id = NEW.book_id
    AND status IN ('pending', 'ready');

  NEW.queue_number = max_queue + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS auto_queue_number ON reservations;
CREATE TRIGGER auto_queue_number
  BEFORE INSERT ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION set_reservation_queue();

-- ── 4. Function Supabase: aktifkan reservasi berikutnya ─────
-- (Opsional — logic utama di server action Next.js)
-- Bisa dipanggil via supabase.rpc('activate_next_reservation', { p_book_id: '...' })

CREATE OR REPLACE FUNCTION activate_next_reservation(p_book_id UUID)
RETURNS JSON AS $$
DECLARE
  v_next    reservations%ROWTYPE;
  v_expires TIMESTAMPTZ;
BEGIN
  -- Expire ready yang sudah lewat
  UPDATE reservations
     SET status = 'expired'
   WHERE book_id = p_book_id
     AND status  = 'ready'
     AND expires_at < NOW();

  -- Cek masih ada ready aktif
  IF EXISTS (
    SELECT 1 FROM reservations
    WHERE book_id = p_book_id AND status = 'ready'
  ) THEN
    RETURN json_build_object('activated', false, 'reason', 'ada_ready_aktif');
  END IF;

  -- Ambil pending pertama
  SELECT * INTO v_next
  FROM reservations
  WHERE book_id = p_book_id
    AND status  = 'pending'
  ORDER BY queue_number ASC, created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN json_build_object('activated', false, 'reason', 'tidak_ada_antrian');
  END IF;

  v_expires := NOW() + INTERVAL '2 days';

  UPDATE reservations
     SET status     = 'ready',
         expires_at = v_expires,
         updated_at = NOW()
   WHERE id = v_next.id;

  RETURN json_build_object(
    'activated',    true,
    'reservation_id', v_next.id,
    'member_id',    v_next.member_id,
    'expires_at',   v_expires
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute ke authenticated users (dipanggil server-side)
GRANT EXECUTE ON FUNCTION activate_next_reservation TO authenticated;

-- ── 5. Realtime untuk reservations ──────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
