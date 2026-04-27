-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- SQL Schema untuk Supabase
-- Versi: 1.0.0
-- ============================================================
-- Instruksi: Jalankan file ini di Supabase SQL Editor
-- (https://app.supabase.com > SQL Editor > New Query)
-- Jalankan dalam urutan: schema → policies → indexes → seed
-- ============================================================


-- ============================================================
-- EXTENSION & SETUP
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ============================================================
-- ENUM TYPES
-- ============================================================
DO $$ BEGIN
  CREATE TYPE loan_status_enum AS ENUM ('active', 'returned', 'overdue', 'lost');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fine_status_enum AS ENUM ('unpaid', 'paid', 'waived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE member_status_enum AS ENUM ('active', 'inactive', 'blocked', 'suspended', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE reservation_status_enum AS ENUM ('pending', 'ready', 'fulfilled', 'cancelled', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================
-- TABEL 1: book_categories
-- Kategori / klasifikasi buku
-- ============================================================
CREATE TABLE IF NOT EXISTS book_categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE book_categories IS 'Kategori atau klasifikasi koleksi buku perpustakaan';
COMMENT ON COLUMN book_categories.name IS 'Nama kategori, bersifat unik';


-- ============================================================
-- TABEL 2: books
-- Koleksi buku perpustakaan
-- ============================================================
CREATE TABLE IF NOT EXISTS books (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title          VARCHAR(500) NOT NULL,
  author         VARCHAR(300) NOT NULL,
  publisher      VARCHAR(300),
  year           SMALLINT CHECK (year >= 1000 AND year <= EXTRACT(YEAR FROM NOW()) + 1),
  isbn           VARCHAR(20) UNIQUE,
  category_id    UUID REFERENCES book_categories(id) ON DELETE SET NULL,
  description    TEXT,
  cover_url      TEXT,
  rack_location  VARCHAR(50),         -- Contoh: 'R1-A3', 'R2-B1'
  stock          SMALLINT NOT NULL DEFAULT 1 CHECK (stock >= 0),
  total_stock    SMALLINT NOT NULL DEFAULT 1 CHECK (total_stock >= 1),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT stock_not_exceed_total CHECK (stock <= total_stock)
);

COMMENT ON TABLE books IS 'Koleksi buku yang dimiliki perpustakaan';
COMMENT ON COLUMN books.stock IS 'Jumlah stok buku yang tersedia untuk dipinjam saat ini';
COMMENT ON COLUMN books.total_stock IS 'Total keseluruhan eksemplar buku yang dimiliki';
COMMENT ON COLUMN books.rack_location IS 'Lokasi rak penyimpanan buku, contoh: R1-A3';

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_books_updated_at ON books;
CREATE TRIGGER set_books_updated_at
  BEFORE UPDATE ON books
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


-- ============================================================
-- TABEL 3: members
-- Anggota perpustakaan (terhubung ke auth.users Supabase)
-- ============================================================
CREATE TABLE IF NOT EXISTS members (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name         VARCHAR(200) NOT NULL,
  nim          VARCHAR(50) UNIQUE,              -- Nomor Induk Mahasiswa/Pegawai
  email        VARCHAR(200) NOT NULL UNIQUE,
  phone        VARCHAR(20),
  address      TEXT,
  status       member_status_enum NOT NULL DEFAULT 'active',
  member_since DATE NOT NULL DEFAULT CURRENT_DATE,
  photo_url    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE members IS 'Data anggota perpustakaan';
COMMENT ON COLUMN members.user_id IS 'Referensi ke auth.users Supabase untuk login';
COMMENT ON COLUMN members.nim IS 'Nomor Induk Mahasiswa atau ID pegawai';
COMMENT ON COLUMN members.status IS 'Status keanggotaan: active/inactive/blocked/suspended/expired';

DROP TRIGGER IF EXISTS set_members_updated_at ON members;
CREATE TRIGGER set_members_updated_at
  BEFORE UPDATE ON members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


-- ============================================================
-- TABEL 4: loans
-- Data peminjaman buku
-- ============================================================
CREATE TABLE IF NOT EXISTS loans (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id      UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  member_id    UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  loan_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date     DATE NOT NULL,
  return_date  DATE,
  status       loan_status_enum NOT NULL DEFAULT 'active',
  notes        TEXT,
  processed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,  -- Pustakawan yg memproses
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT return_after_loan CHECK (return_date IS NULL OR return_date >= loan_date),
  CONSTRAINT due_after_loan CHECK (due_date > loan_date)
);

COMMENT ON TABLE loans IS 'Catatan peminjaman buku oleh anggota';
COMMENT ON COLUMN loans.processed_by IS 'ID pustakawan yang memproses peminjaman/pengembalian';

DROP TRIGGER IF EXISTS set_loans_updated_at ON loans;
CREATE TRIGGER set_loans_updated_at
  BEFORE UPDATE ON loans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Auto-update stock buku saat peminjaman
CREATE OR REPLACE FUNCTION handle_loan_stock()
RETURNS TRIGGER AS $$
BEGIN
  -- Saat buku dipinjam (INSERT dengan status active)
  IF TG_OP = 'INSERT' AND NEW.status = 'active' THEN
    UPDATE books SET stock = stock - 1 WHERE id = NEW.book_id AND stock > 0;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Stok buku tidak tersedia';
    END IF;
  END IF;

  -- Saat buku dikembalikan (UPDATE status dari active/overdue ke returned)
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status IN ('active', 'overdue') AND NEW.status = 'returned' THEN
      UPDATE books SET stock = stock + 1 WHERE id = NEW.book_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS manage_book_stock ON loans;
CREATE TRIGGER manage_book_stock
  AFTER INSERT OR UPDATE ON loans
  FOR EACH ROW
  EXECUTE FUNCTION handle_loan_stock();


-- ============================================================
-- TABEL 5: fines
-- Denda keterlambatan atau kehilangan buku
-- ============================================================
CREATE TABLE IF NOT EXISTS fines (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  loan_id      UUID NOT NULL REFERENCES loans(id) ON DELETE RESTRICT,
  member_id    UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  amount       INTEGER NOT NULL CHECK (amount > 0),  -- dalam Rupiah
  reason       TEXT NOT NULL,
  status       fine_status_enum NOT NULL DEFAULT 'unpaid',
  paid_at      TIMESTAMPTZ,
  fine_type       VARCHAR(50) DEFAULT 'late_return',   -- 'late_return'|'damage'|'lost'
  payment_method  VARCHAR(50),                           -- 'tunai'|'transfer'
  payment_note    TEXT,
  waived_by       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  waived_at       TIMESTAMPTZ,
  waived_note     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT paid_at_required_when_paid CHECK (
    (status = 'paid' AND paid_at IS NOT NULL) OR status != 'paid'
  )
);

COMMENT ON TABLE fines IS 'Denda akibat keterlambatan pengembalian atau kehilangan buku';
COMMENT ON COLUMN fines.amount IS 'Jumlah denda dalam Rupiah';
COMMENT ON COLUMN fines.waived_by IS 'ID admin/pustakawan yang membebaskan denda';

DROP TRIGGER IF EXISTS set_fines_updated_at ON fines;
CREATE TRIGGER set_fines_updated_at
  BEFORE UPDATE ON fines
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Auto-suspend member jika total denda tidak dibayar melebihi threshold
CREATE OR REPLACE FUNCTION check_member_suspension()
RETURNS TRIGGER AS $$
DECLARE
  total_unpaid INTEGER;
BEGIN
  SELECT COALESCE(SUM(amount), 0) INTO total_unpaid
  FROM fines
  WHERE member_id = NEW.member_id AND status = 'unpaid';

  IF total_unpaid >= 50000 THEN  -- Suspend jika denda >= Rp 50.000
    UPDATE members SET status = 'blocked' WHERE id = NEW.member_id AND status = 'active';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS auto_suspend_member ON fines;
CREATE TRIGGER auto_suspend_member
  AFTER INSERT OR UPDATE ON fines
  FOR EACH ROW
  EXECUTE FUNCTION check_member_suspension();


-- ============================================================
-- TABEL 6: reservations
-- Reservasi / antrian buku yang sedang dipinjam
-- ============================================================
CREATE TABLE IF NOT EXISTS reservations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id       UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  member_id     UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  reserved_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '3 days'),
  status        reservation_status_enum NOT NULL DEFAULT 'pending',
  queue_number  SMALLINT NOT NULL DEFAULT 1,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Satu anggota hanya bisa reservasi buku yang sama sekali
  CONSTRAINT unique_active_reservation
    UNIQUE NULLS NOT DISTINCT (book_id, member_id)
);

COMMENT ON TABLE reservations IS 'Antrian reservasi buku yang sedang tidak tersedia';
COMMENT ON COLUMN reservations.queue_number IS 'Nomor antrian dalam daftar tunggu untuk buku ini';
COMMENT ON COLUMN reservations.expires_at IS 'Batas waktu pengambilan setelah buku tersedia';

DROP TRIGGER IF EXISTS set_reservations_updated_at ON reservations;
CREATE TRIGGER set_reservations_updated_at
  BEFORE UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Auto-set queue_number saat insert reservasi
CREATE OR REPLACE FUNCTION set_reservation_queue()
RETURNS TRIGGER AS $$
DECLARE
  max_queue SMALLINT;
BEGIN
  SELECT COALESCE(MAX(queue_number), 0) INTO max_queue
  FROM reservations
  WHERE book_id = NEW.book_id AND status IN ('pending', 'ready');

  NEW.queue_number = max_queue + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS auto_queue_number ON reservations;
CREATE TRIGGER auto_queue_number
  BEFORE INSERT ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION set_reservation_queue();


-- ============================================================
-- INDEXES (untuk performa query)
-- ============================================================

-- books
CREATE INDEX IF NOT EXISTS idx_books_category ON books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_title ON books USING gin(to_tsvector('indonesian', title));
CREATE INDEX IF NOT EXISTS idx_books_author ON books USING gin(to_tsvector('indonesian', author));
CREATE INDEX IF NOT EXISTS idx_books_isbn ON books(isbn) WHERE isbn IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_books_stock ON books(stock) WHERE stock > 0;

-- members
CREATE INDEX IF NOT EXISTS idx_members_user_id ON members(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_members_nim ON members(nim) WHERE nim IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);

-- loans
CREATE INDEX IF NOT EXISTS idx_loans_book_id ON loans(book_id);
CREATE INDEX IF NOT EXISTS idx_loans_member_id ON loans(member_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_loans_due_date ON loans(due_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_loans_overdue ON loans(due_date, status) WHERE status = 'active' AND due_date < CURRENT_DATE;

-- fines
CREATE INDEX IF NOT EXISTS idx_fines_loan_id ON fines(loan_id);
CREATE INDEX IF NOT EXISTS idx_fines_member_id ON fines(member_id);
CREATE INDEX IF NOT EXISTS idx_fines_status ON fines(status);

-- reservations
CREATE INDEX IF NOT EXISTS idx_reservations_book_id ON reservations(book_id);
CREATE INDEX IF NOT EXISTS idx_reservations_member_id ON reservations(member_id);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
CREATE INDEX IF NOT EXISTS idx_reservations_expires ON reservations(expires_at) WHERE status IN ('pending', 'ready');


-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS pada semua tabel
ALTER TABLE book_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- HELPER FUNCTION: Cek role user saat ini
-- ============================================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN COALESCE(
    current_setting('request.jwt.claims', true)::json->>'role',
    (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid())
  );
EXCEPTION
  WHEN OTHERS THEN RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_admin_or_librarian()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() IN ('admin', 'librarian');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_member_id_for_user()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT id FROM members WHERE user_id = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ============================================================
-- RLS POLICIES: book_categories
-- ============================================================
DROP POLICY IF EXISTS "categories_public_read" ON book_categories;
CREATE POLICY "categories_public_read"
  ON book_categories FOR SELECT
  USING (true);  -- Semua user (termasuk anon) bisa lihat kategori

DROP POLICY IF EXISTS "categories_admin_write" ON book_categories;
CREATE POLICY "categories_admin_write"
  ON book_categories FOR ALL
  USING (is_admin_or_librarian())
  WITH CHECK (is_admin_or_librarian());


-- ============================================================
-- RLS POLICIES: books
-- ============================================================
DROP POLICY IF EXISTS "books_public_read" ON books;
CREATE POLICY "books_public_read"
  ON books FOR SELECT
  USING (true);  -- Katalog buku bisa dilihat semua orang (termasuk tamu)

DROP POLICY IF EXISTS "books_staff_write" ON books;
CREATE POLICY "books_staff_write"
  ON books FOR INSERT
  WITH CHECK (is_admin_or_librarian());

DROP POLICY IF EXISTS "books_staff_update" ON books;
CREATE POLICY "books_staff_update"
  ON books FOR UPDATE
  USING (is_admin_or_librarian());

DROP POLICY IF EXISTS "books_admin_delete" ON books;
CREATE POLICY "books_admin_delete"
  ON books FOR DELETE
  USING (get_user_role() = 'admin');


-- ============================================================
-- RLS POLICIES: members
-- ============================================================
DROP POLICY IF EXISTS "members_staff_read_all" ON members;
CREATE POLICY "members_staff_read_all"
  ON members FOR SELECT
  USING (
    is_admin_or_librarian()
    OR user_id = auth.uid()  -- Anggota hanya bisa lihat data sendiri
  );

DROP POLICY IF EXISTS "members_self_update" ON members;
CREATE POLICY "members_self_update"
  ON members FOR UPDATE
  USING (
    is_admin_or_librarian()
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "members_staff_insert" ON members;
CREATE POLICY "members_staff_insert"
  ON members FOR INSERT
  WITH CHECK (is_admin_or_librarian() OR auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "members_admin_delete" ON members;
CREATE POLICY "members_admin_delete"
  ON members FOR DELETE
  USING (get_user_role() = 'admin');


-- ============================================================
-- RLS POLICIES: loans
-- ============================================================
DROP POLICY IF EXISTS "loans_staff_read_all" ON loans;
CREATE POLICY "loans_staff_read_all"
  ON loans FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "loans_staff_write" ON loans;
CREATE POLICY "loans_staff_write"
  ON loans FOR INSERT
  WITH CHECK (is_admin_or_librarian());

DROP POLICY IF EXISTS "loans_staff_update" ON loans;
CREATE POLICY "loans_staff_update"
  ON loans FOR UPDATE
  USING (is_admin_or_librarian());

DROP POLICY IF EXISTS "loans_admin_delete" ON loans;
CREATE POLICY "loans_admin_delete"
  ON loans FOR DELETE
  USING (get_user_role() = 'admin');


-- ============================================================
-- RLS POLICIES: fines
-- ============================================================
DROP POLICY IF EXISTS "fines_staff_read_all" ON fines;
CREATE POLICY "fines_staff_read_all"
  ON fines FOR SELECT
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "fines_staff_write" ON fines;
CREATE POLICY "fines_staff_write"
  ON fines FOR INSERT
  WITH CHECK (is_admin_or_librarian());

DROP POLICY IF EXISTS "fines_staff_update" ON fines;
CREATE POLICY "fines_staff_update"
  ON fines FOR UPDATE
  USING (is_admin_or_librarian());

DROP POLICY IF EXISTS "fines_admin_delete" ON fines;
CREATE POLICY "fines_admin_delete"
  ON fines FOR DELETE
  USING (get_user_role() = 'admin');


-- ============================================================
-- RLS POLICIES: reservations
-- ============================================================
DROP POLICY IF EXISTS "reservations_staff_read_all" ON reservations;
CREATE POLICY "reservations_staff_read_all"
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

DROP POLICY IF EXISTS "reservations_staff_update" ON reservations;
CREATE POLICY "reservations_staff_update"
  ON reservations FOR UPDATE
  USING (
    is_admin_or_librarian()
    OR member_id = get_member_id_for_user()
  );

DROP POLICY IF EXISTS "reservations_cancel" ON reservations;
CREATE POLICY "reservations_cancel"
  ON reservations FOR DELETE
  USING (
    get_user_role() = 'admin'
    OR member_id = get_member_id_for_user()
  );


-- ============================================================
-- VIEWS (untuk kemudahan query)
-- ============================================================

-- View: Peminjaman aktif dengan detail
CREATE OR REPLACE VIEW v_active_loans AS
SELECT
  l.id,
  l.loan_date,
  l.due_date,
  l.status,
  l.notes,
  CURRENT_DATE - l.due_date AS days_overdue,
  b.id AS book_id,
  b.title AS book_title,
  b.author AS book_author,
  b.cover_url,
  m.id AS member_id,
  m.name AS member_name,
  m.nim AS member_nim,
  m.email AS member_email
FROM loans l
JOIN books b ON b.id = l.book_id
JOIN members m ON m.id = l.member_id
WHERE l.status IN ('active', 'overdue');

-- View: Denda belum dibayar dengan detail
CREATE OR REPLACE VIEW v_unpaid_fines AS
SELECT
  f.id,
  f.amount,
  f.reason,
  f.created_at,
  m.id AS member_id,
  m.name AS member_name,
  m.nim AS member_nim,
  b.title AS book_title,
  l.loan_date,
  l.due_date,
  l.return_date
FROM fines f
JOIN members m ON m.id = f.member_id
JOIN loans l ON l.id = f.loan_id
JOIN books b ON b.id = l.book_id
WHERE f.status = 'unpaid';

-- View: Statistik dashboard
CREATE OR REPLACE VIEW v_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM books) AS total_books,
  (SELECT COALESCE(SUM(total_stock), 0) FROM books) AS total_copies,
  (SELECT COUNT(*) FROM members WHERE status = 'active') AS active_members,
  (SELECT COUNT(*) FROM loans WHERE status = 'active') AS active_loans,
  (SELECT COUNT(*) FROM loans WHERE status = 'overdue' OR (status = 'active' AND due_date < CURRENT_DATE)) AS overdue_loans,
  (SELECT COALESCE(SUM(amount), 0) FROM fines WHERE status = 'unpaid') AS total_unpaid_fines,
  (SELECT COUNT(*) FROM reservations WHERE status IN ('pending', 'ready')) AS active_reservations;
