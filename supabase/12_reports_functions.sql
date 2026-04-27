-- ============================================================
-- SIPUS — 12_reports_functions.sql
-- Fungsi-fungsi SQL helper untuk modul Laporan & Statistik
-- Jalankan setelah 11_member_portal_rls.sql
-- ============================================================

-- ============================================================
-- FUNGSI 1: get_loan_stats_by_period
-- Statistik ringkasan peminjaman untuk rentang tanggal tertentu
-- Digunakan oleh: getLoanStats() di lib/actions/reports.js
-- ============================================================
CREATE OR REPLACE FUNCTION get_loan_stats_by_period(
  p_start DATE,
  p_end   DATE
)
RETURNS TABLE (
  total_loans     BIGINT,
  total_returned  BIGINT,
  on_time         BIGINT,
  late            BIGINT,
  still_overdue   BIGINT,
  total_fines     BIGINT,
  paid_fines      BIGINT
)
LANGUAGE plpgsql SECURITY DEFINER STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(l.id)                                                                  AS total_loans,
    COUNT(l.id) FILTER (WHERE l.status = 'returned')                            AS total_returned,
    COUNT(l.id) FILTER (WHERE l.status = 'returned' AND l.return_date <= l.due_date) AS on_time,
    COUNT(l.id) FILTER (WHERE l.status = 'returned' AND l.return_date > l.due_date)  AS late,
    COUNT(l.id) FILTER (
      WHERE l.status = 'overdue'
         OR (l.status = 'active' AND l.due_date < CURRENT_DATE)
    )                                                                             AS still_overdue,
    COALESCE((
      SELECT SUM(f.amount)
      FROM fines f
      WHERE f.created_at::DATE BETWEEN p_start AND p_end
    ), 0)::BIGINT                                                                AS total_fines,
    COALESCE((
      SELECT SUM(f.amount)
      FROM fines f
      WHERE f.created_at::DATE BETWEEN p_start AND p_end
        AND f.status = 'paid'
    ), 0)::BIGINT                                                                AS paid_fines
  FROM loans l
  WHERE l.loan_date BETWEEN p_start AND p_end;
END;
$$;

GRANT EXECUTE ON FUNCTION get_loan_stats_by_period TO authenticated;
COMMENT ON FUNCTION get_loan_stats_by_period IS
  'Ringkasan statistik peminjaman untuk rentang tanggal — digunakan modul Laporan';


-- ============================================================
-- FUNGSI 2: get_daily_loans
-- Jumlah peminjaman per hari untuk N hari terakhir
-- Digunakan oleh: getDailyLoans() di lib/actions/reports.js
-- ============================================================
CREATE OR REPLACE FUNCTION get_daily_loans(p_days INTEGER DEFAULT 30)
RETURNS TABLE (
  loan_day   DATE,
  total      BIGINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    g.day::DATE  AS loan_day,
    COUNT(l.id)  AS total
  FROM generate_series(
    CURRENT_DATE - (p_days - 1),
    CURRENT_DATE,
    INTERVAL '1 day'
  ) AS g(day)
  LEFT JOIN loans l
    ON l.loan_date = g.day::DATE
  GROUP BY g.day
  ORDER BY g.day;
$$;

GRANT EXECUTE ON FUNCTION get_daily_loans TO authenticated;
COMMENT ON FUNCTION get_daily_loans IS
  'Jumlah peminjaman per hari untuk N hari terakhir — digunakan modul Laporan';


-- ============================================================
-- FUNGSI 3: get_popular_books
-- Top N buku paling banyak dipinjam
-- ============================================================
CREATE OR REPLACE FUNCTION get_popular_books(p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  book_id    UUID,
  title      TEXT,
  author     TEXT,
  category   TEXT,
  cover_url  TEXT,
  loan_count BIGINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    b.id         AS book_id,
    b.title,
    b.author,
    bc.name      AS category,
    b.cover_url,
    COUNT(l.id)  AS loan_count
  FROM books b
  LEFT JOIN loans l        ON l.book_id = b.id
  LEFT JOIN book_categories bc ON bc.id = b.category_id
  GROUP BY b.id, b.title, b.author, bc.name, b.cover_url
  HAVING COUNT(l.id) > 0
  ORDER BY loan_count DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION get_popular_books TO authenticated;
COMMENT ON FUNCTION get_popular_books IS
  'Top N buku paling banyak dipinjam — digunakan modul Laporan';


-- ============================================================
-- FUNGSI 4: get_category_loan_distribution
-- Distribusi peminjaman per kategori buku
-- ============================================================
CREATE OR REPLACE FUNCTION get_category_loan_distribution()
RETURNS TABLE (
  category_name TEXT,
  loan_count    BIGINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    COALESCE(bc.name, 'Tanpa Kategori') AS category_name,
    COUNT(l.id)                          AS loan_count
  FROM loans l
  JOIN books b           ON b.id = l.book_id
  LEFT JOIN book_categories bc ON bc.id = b.category_id
  GROUP BY bc.name
  ORDER BY loan_count DESC;
$$;

GRANT EXECUTE ON FUNCTION get_category_loan_distribution TO authenticated;
COMMENT ON FUNCTION get_category_loan_distribution IS
  'Distribusi peminjaman per kategori — digunakan untuk pie chart Laporan';


-- ============================================================
-- FUNGSI 5: get_monthly_fines
-- Total denda per bulan untuk N bulan terakhir
-- ============================================================
CREATE OR REPLACE FUNCTION get_monthly_fines(p_months INTEGER DEFAULT 12)
RETURNS TABLE (
  month_key    TEXT,   -- 'YYYY-MM'
  total_amount BIGINT,
  paid_amount  BIGINT,
  unpaid_amount BIGINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    TO_CHAR(g.month, 'YYYY-MM')                                        AS month_key,
    COALESCE(SUM(f.amount), 0)::BIGINT                                 AS total_amount,
    COALESCE(SUM(f.amount) FILTER (WHERE f.status = 'paid'), 0)::BIGINT  AS paid_amount,
    COALESCE(SUM(f.amount) FILTER (WHERE f.status = 'unpaid'), 0)::BIGINT AS unpaid_amount
  FROM generate_series(
    DATE_TRUNC('month', NOW()) - ((p_months - 1) || ' months')::INTERVAL,
    DATE_TRUNC('month', NOW()),
    INTERVAL '1 month'
  ) AS g(month)
  LEFT JOIN fines f
    ON DATE_TRUNC('month', f.created_at) = g.month
  GROUP BY g.month
  ORDER BY g.month;
$$;

GRANT EXECUTE ON FUNCTION get_monthly_fines TO authenticated;
COMMENT ON FUNCTION get_monthly_fines IS
  'Total denda per bulan — digunakan untuk bar chart denda Laporan';


-- ============================================================
-- FUNGSI 6: get_active_members
-- Anggota paling aktif berdasarkan jumlah peminjaman
-- ============================================================
CREATE OR REPLACE FUNCTION get_active_members(p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  member_id  UUID,
  name       TEXT,
  nim        TEXT,
  email      TEXT,
  status     member_status_enum,
  loan_count BIGINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    m.id   AS member_id,
    m.name,
    m.nim,
    m.email,
    m.status,
    COUNT(l.id) AS loan_count
  FROM members m
  JOIN loans l ON l.member_id = m.id
  GROUP BY m.id, m.name, m.nim, m.email, m.status
  ORDER BY loan_count DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION get_active_members TO authenticated;
COMMENT ON FUNCTION get_active_members IS
  'Top N anggota paling aktif — digunakan modul Laporan';


-- ============================================================
-- FUNGSI 7: get_never_borrowed_books
-- Buku yang belum pernah dipinjam sama sekali
-- ============================================================
CREATE OR REPLACE FUNCTION get_never_borrowed_books(p_limit INTEGER DEFAULT 50)
RETURNS TABLE (
  book_id       UUID,
  title         TEXT,
  author        TEXT,
  category      TEXT,
  rack_location TEXT,
  total_stock   SMALLINT,
  year          SMALLINT
)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    b.id            AS book_id,
    b.title,
    b.author,
    bc.name         AS category,
    b.rack_location,
    b.total_stock,
    b.year
  FROM books b
  LEFT JOIN book_categories bc ON bc.id = b.category_id
  WHERE b.id NOT IN (
    SELECT DISTINCT book_id FROM loans WHERE book_id IS NOT NULL
  )
  ORDER BY b.title
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION get_never_borrowed_books TO authenticated;
COMMENT ON FUNCTION get_never_borrowed_books IS
  'Buku yang belum pernah dipinjam — digunakan modul Laporan';


-- ============================================================
-- VIEW: v_reports_summary
-- Ringkasan cepat untuk dashboard laporan
-- ============================================================
CREATE OR REPLACE VIEW v_reports_summary AS
SELECT
  -- Peminjaman
  (SELECT COUNT(*) FROM loans WHERE loan_date >= DATE_TRUNC('month', NOW())) AS loans_this_month,
  (SELECT COUNT(*) FROM loans WHERE loan_date >= DATE_TRUNC('week', NOW()))  AS loans_this_week,
  -- Overdue
  (SELECT COUNT(*) FROM loans WHERE status = 'overdue'
    OR (status = 'active' AND due_date < CURRENT_DATE))                      AS total_overdue,
  -- Denda
  (SELECT COALESCE(SUM(amount), 0) FROM fines WHERE status = 'unpaid')       AS total_unpaid_fines,
  (SELECT COALESCE(SUM(amount), 0) FROM fines
    WHERE status = 'paid'
      AND paid_at >= DATE_TRUNC('month', NOW()))                             AS paid_fines_this_month,
  -- Koleksi tidak aktif
  (SELECT COUNT(*) FROM books
    WHERE id NOT IN (SELECT DISTINCT book_id FROM loans WHERE book_id IS NOT NULL)) AS never_borrowed_count;

COMMENT ON VIEW v_reports_summary IS
  'Ringkasan statistik laporan untuk header dashboard admin';
