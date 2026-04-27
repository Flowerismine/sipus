-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- SQL Functions & Stored Procedures
-- ============================================================
-- Fungsi-fungsi tambahan yang bisa dipanggil via Supabase RPC
-- Contoh: supabase.rpc('get_overdue_loans')
-- ============================================================


-- ============================================================
-- 1. Ambil semua peminjaman yang sudah jatuh tempo
-- ============================================================
CREATE OR REPLACE FUNCTION get_overdue_loans()
RETURNS TABLE (
  loan_id       UUID,
  book_title    TEXT,
  member_name   TEXT,
  member_email  TEXT,
  due_date      DATE,
  days_overdue  INT,
  fine_estimate INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    l.id                                          AS loan_id,
    b.title                                       AS book_title,
    m.name                                        AS member_name,
    m.email                                       AS member_email,
    l.due_date                                    AS due_date,
    (CURRENT_DATE - l.due_date)::INT              AS days_overdue,
    ((CURRENT_DATE - l.due_date) * 1000)::INT     AS fine_estimate  -- Rp 1.000/hari
  FROM loans l
  JOIN books b   ON b.id = l.book_id
  JOIN members m ON m.id = l.member_id
  WHERE l.status = 'active'
    AND l.due_date < CURRENT_DATE
  ORDER BY days_overdue DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 2. Update semua peminjaman aktif yang jatuh tempo → overdue
--    (Jalankan via CRON job harian)
-- ============================================================
CREATE OR REPLACE FUNCTION mark_overdue_loans()
RETURNS INT AS $$
DECLARE
  updated_count INT;
BEGIN
  UPDATE loans
  SET status = 'overdue'
  WHERE status = 'active'
    AND due_date < CURRENT_DATE;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 3. Expire reservasi yang sudah melewati batas waktu
--    (Jalankan via CRON job harian)
-- ============================================================
CREATE OR REPLACE FUNCTION expire_reservations()
RETURNS INT AS $$
DECLARE
  expired_count INT;
BEGIN
  UPDATE reservations
  SET status = 'expired'
  WHERE status IN ('pending', 'ready')
    AND expires_at < NOW();

  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 4. Hitung total denda anggota tertentu
-- ============================================================
CREATE OR REPLACE FUNCTION get_member_total_fine(p_member_id UUID)
RETURNS TABLE (
  total_unpaid  INT,
  total_paid    INT,
  total_waived  INT,
  fine_count    INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE status = 'unpaid'), 0)::INT  AS total_unpaid,
    COALESCE(SUM(amount) FILTER (WHERE status = 'paid'),   0)::INT  AS total_paid,
    COALESCE(SUM(amount) FILTER (WHERE status = 'waived'), 0)::INT  AS total_waived,
    COUNT(*)::INT                                                    AS fine_count
  FROM fines
  WHERE member_id = p_member_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ============================================================
-- 5. Statistik peminjaman per bulan (untuk grafik)
-- ============================================================
CREATE OR REPLACE FUNCTION get_monthly_loan_stats(months_back INT DEFAULT 6)
RETURNS TABLE (
  month       TEXT,
  total_loans BIGINT,
  returned    BIGINT,
  overdue     BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    TO_CHAR(DATE_TRUNC('month', loan_date::DATE), 'YYYY-MM') AS month,
    COUNT(*)                                                  AS total_loans,
    COUNT(*) FILTER (WHERE status = 'returned')               AS returned,
    COUNT(*) FILTER (WHERE status IN ('overdue', 'lost'))     AS overdue
  FROM loans
  WHERE loan_date >= DATE_TRUNC('month', NOW() - (months_back || ' months')::INTERVAL)
  GROUP BY DATE_TRUNC('month', loan_date::DATE)
  ORDER BY DATE_TRUNC('month', loan_date::DATE) ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ============================================================
-- 6. Notifikasi: ambil peminjaman yang jatuh tempo 1-3 hari lagi
-- ============================================================
CREATE OR REPLACE FUNCTION get_due_soon_loans(days_ahead INT DEFAULT 3)
RETURNS TABLE (
  loan_id      UUID,
  book_title   TEXT,
  member_name  TEXT,
  member_email TEXT,
  due_date     DATE,
  days_left    INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    l.id                                AS loan_id,
    b.title                             AS book_title,
    m.name                              AS member_name,
    m.email                             AS member_email,
    l.due_date                          AS due_date,
    (l.due_date - CURRENT_DATE)::INT    AS days_left
  FROM loans l
  JOIN books   b ON b.id = l.book_id
  JOIN members m ON m.id = l.member_id
  WHERE l.status = 'active'
    AND l.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + days_ahead
  ORDER BY l.due_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ============================================================
-- 7. Cek ketersediaan buku + info antrian reservasi
-- ============================================================
CREATE OR REPLACE FUNCTION check_book_availability(p_book_id UUID)
RETURNS TABLE (
  book_id         UUID,
  title           TEXT,
  stock           INT,
  total_stock     INT,
  active_loans    BIGINT,
  queue_length    BIGINT,
  is_available    BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    b.id                                                              AS book_id,
    b.title                                                           AS title,
    b.stock                                                           AS stock,
    b.total_stock                                                     AS total_stock,
    COUNT(DISTINCT l.id) FILTER (WHERE l.status IN ('active','overdue')) AS active_loans,
    COUNT(DISTINCT r.id) FILTER (WHERE r.status IN ('pending','ready'))  AS queue_length,
    (b.stock > 0)                                                     AS is_available
  FROM books b
  LEFT JOIN loans       l ON l.book_id = b.id
  LEFT JOIN reservations r ON r.book_id = b.id
  WHERE b.id = p_book_id
  GROUP BY b.id, b.title, b.stock, b.total_stock;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ============================================================
-- Jadwal Cron (Supabase pg_cron)
-- Aktifkan di: Supabase Dashboard → Database → Extensions → pg_cron
-- ============================================================
/*
-- Jalankan setiap hari pukul 01:00 WIB (UTC+7 = 18:00 UTC hari sebelumnya)
SELECT cron.schedule(
  'mark-overdue-loans',
  '0 18 * * *',
  $$ SELECT mark_overdue_loans(); $$
);

SELECT cron.schedule(
  'expire-reservations',
  '5 18 * * *',
  $$ SELECT expire_reservations(); $$
);
*/
