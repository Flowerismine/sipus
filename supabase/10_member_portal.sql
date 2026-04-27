-- ============================================================
-- SIPUS — 10_member_portal.sql
-- SQL tambahan untuk area portal anggota (member)
-- Jalankan setelah 09_opac_public_access.sql
-- ============================================================

-- ============================================================
-- VIEW: v_member_loan_summary
-- Ringkasan peminjaman per anggota (untuk dashboard member)
-- ============================================================
CREATE OR REPLACE VIEW v_member_loan_summary AS
SELECT
  m.id                                              AS member_id,
  m.user_id,
  COUNT(l.id) FILTER (WHERE l.status IN ('active', 'overdue'))
                                                    AS active_loans,
  COUNT(l.id) FILTER (WHERE l.status = 'overdue' OR (l.status = 'active' AND l.due_date < CURRENT_DATE))
                                                    AS overdue_loans,
  COUNT(l.id) FILTER (WHERE l.status IN ('active', 'overdue') AND l.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7)
                                                    AS due_within_7_days,
  COALESCE(SUM(f.amount) FILTER (WHERE f.status = 'unpaid'), 0)
                                                    AS total_unpaid_fines,
  COUNT(f.id) FILTER (WHERE f.status = 'unpaid')   AS unpaid_fine_count,
  COUNT(r.id) FILTER (WHERE r.status IN ('pending', 'ready'))
                                                    AS active_reservations
FROM members m
LEFT JOIN loans       l ON l.member_id = m.id
LEFT JOIN fines       f ON f.member_id = m.id
LEFT JOIN reservations r ON r.member_id = m.id
GROUP BY m.id, m.user_id;

COMMENT ON VIEW v_member_loan_summary IS 'Statistik ringkasan untuk dashboard portal anggota';

-- RLS untuk view (ikut policy tabel members)
-- View mewarisi RLS dari tabel dasarnya (members), jadi tidak perlu policy terpisah.


-- ============================================================
-- VIEW: v_member_loans_detail
-- Detail peminjaman per anggota dengan info denda
-- ============================================================
CREATE OR REPLACE VIEW v_member_loans_detail AS
SELECT
  l.id,
  l.member_id,
  l.loan_date,
  l.due_date,
  l.return_date,
  l.status,
  l.notes,
  l.created_at,
  -- Days info
  CASE
    WHEN l.status IN ('active', 'overdue') THEN (l.due_date - CURRENT_DATE)
    ELSE NULL
  END                                               AS days_left,
  CASE
    WHEN l.return_date IS NOT NULL AND l.return_date > l.due_date
      THEN (l.return_date - l.due_date)
    WHEN l.status IN ('active', 'overdue') AND l.due_date < CURRENT_DATE
      THEN (CURRENT_DATE - l.due_date)
    ELSE 0
  END                                               AS days_overdue,
  -- Book info
  b.id                                              AS book_id,
  b.title                                           AS book_title,
  b.author                                          AS book_author,
  b.cover_url,
  -- Fine info (hanya denda pertama)
  f.id                                              AS fine_id,
  f.amount                                          AS fine_amount,
  f.status                                          AS fine_status,
  f.reason                                          AS fine_reason,
  f.paid_at                                         AS fine_paid_at
FROM loans l
JOIN books   b ON b.id = l.book_id
LEFT JOIN fines f ON f.loan_id = l.id;

COMMENT ON VIEW v_member_loans_detail IS 'Detail peminjaman lengkap dengan info denda untuk portal anggota';


-- ============================================================
-- FUNCTION: get_member_dashboard_data(p_user_id UUID)
-- Ambil semua data dashboard member dalam satu panggilan
-- ============================================================
CREATE OR REPLACE FUNCTION get_member_dashboard_data(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
  v_member_id UUID;
  result JSON;
BEGIN
  -- Ambil member_id
  SELECT id INTO v_member_id FROM members WHERE user_id = p_user_id LIMIT 1;

  IF v_member_id IS NULL THEN
    RETURN json_build_object('error', 'Member not found');
  END IF;

  SELECT json_build_object(
    'member_id',           v_member_id,
    'active_loans',        (SELECT COUNT(*) FROM loans WHERE member_id = v_member_id AND status IN ('active', 'overdue')),
    'overdue_loans',       (SELECT COUNT(*) FROM loans WHERE member_id = v_member_id AND status = 'overdue'),
    'due_within_7_days',   (SELECT COUNT(*) FROM loans WHERE member_id = v_member_id AND status = 'active' AND due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7),
    'total_unpaid_fines',  (SELECT COALESCE(SUM(amount), 0) FROM fines WHERE member_id = v_member_id AND status = 'unpaid'),
    'unpaid_fine_count',   (SELECT COUNT(*) FROM fines WHERE member_id = v_member_id AND status = 'unpaid'),
    'active_reservations', (SELECT COUNT(*) FROM reservations WHERE member_id = v_member_id AND status IN ('pending', 'ready'))
  ) INTO result;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION get_member_dashboard_data IS 'Ambil statistik dashboard untuk satu anggota berdasarkan user_id';

-- Grant akses ke authenticated users
GRANT EXECUTE ON FUNCTION get_member_dashboard_data TO authenticated;


-- ============================================================
-- INDEX tambahan untuk performa query portal member
-- ============================================================

-- Loans: query member_id + status sering digunakan di portal
CREATE INDEX IF NOT EXISTS idx_loans_member_status
  ON loans(member_id, status);

-- Loans: query member_id + due_date untuk filter jatuh tempo
CREATE INDEX IF NOT EXISTS idx_loans_member_due
  ON loans(member_id, due_date)
  WHERE status IN ('active', 'overdue');

-- Fines: query member_id + status untuk denda belum lunas
CREATE INDEX IF NOT EXISTS idx_fines_member_unpaid
  ON fines(member_id, status)
  WHERE status = 'unpaid';

-- Reservations: query member_id + status aktif
CREATE INDEX IF NOT EXISTS idx_reservations_member_active
  ON reservations(member_id, status)
  WHERE status IN ('pending', 'ready');


-- ============================================================
-- RLS tambahan: member bisa update kolom terbatas di members
-- (phone, address saja — tidak bisa ubah name, nim, status)
-- ============================================================

-- Policy yang ada di 01_schema.sql sudah mengizinkan member update
-- baris milik sendiri (user_id = auth.uid()). Policy ini cukup.
-- Jika ingin membatasi kolom yang bisa diupdate, gunakan trigger:

CREATE OR REPLACE FUNCTION prevent_member_field_override()
RETURNS TRIGGER AS $$
BEGIN
  -- Jika bukan admin/librarian, batasi kolom yang bisa diubah
  IF NOT is_admin_or_librarian() THEN
    -- Kembalikan nilai lama untuk kolom yang diproteksi
    NEW.name         := OLD.name;
    NEW.nim          := OLD.nim;
    NEW.email        := OLD.email;
    NEW.status       := OLD.status;
    NEW.member_since := OLD.member_since;
    NEW.user_id      := OLD.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS guard_member_fields ON members;
CREATE TRIGGER guard_member_fields
  BEFORE UPDATE ON members
  FOR EACH ROW
  EXECUTE FUNCTION prevent_member_field_override();

COMMENT ON TRIGGER guard_member_fields ON members IS
  'Mencegah anggota mengubah kolom yang diproteksi (name, nim, email, status, dll)';
