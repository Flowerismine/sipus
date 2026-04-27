-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- Seed Data - Data Contoh
-- ============================================================
-- Jalankan SETELAH 01_schema.sql
-- ============================================================


-- ============================================================
-- SEED: book_categories (2 kategori utama + beberapa tambahan)
-- ============================================================
INSERT INTO book_categories (id, name, description) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Sains & Teknologi',
   'Buku-buku ilmu pengetahuan alam, teknologi informasi, rekayasa, dan ilmu terapan'),
  ('11111111-1111-1111-1111-111111111102', 'Fiksi & Sastra',
   'Novel, cerpen, puisi, dan karya sastra fiksi Indonesia maupun terjemahan'),
  ('11111111-1111-1111-1111-111111111103', 'Sejarah & Budaya',
   'Buku sejarah Indonesia, dunia, dan kajian kebudayaan'),
  ('11111111-1111-1111-1111-111111111104', 'Ekonomi & Bisnis',
   'Ilmu ekonomi, manajemen, akuntansi, dan kewirausahaan'),
  ('11111111-1111-1111-1111-111111111105', 'Referensi & Ensiklopedia',
   'Kamus, ensiklopedia, atlas, dan buku referensi umum')
ON CONFLICT (name) DO NOTHING;


-- ============================================================
-- SEED: books (5 buku contoh)
-- ============================================================
INSERT INTO books (id, title, author, publisher, year, isbn, category_id, description, rack_location, stock, total_stock) VALUES

  ('22222222-2222-2222-2222-222222222201',
   'Pemrograman Web Modern dengan Next.js',
   'Budi Santoso',
   'Penerbit Informatika',
   2023,
   '978-602-1234-56-7',
   '11111111-1111-1111-1111-111111111101',
   'Panduan lengkap membangun aplikasi web modern menggunakan Next.js 14, React 18, dan ekosistem JavaScript terkini. Cocok untuk developer pemula hingga menengah yang ingin menguasai full-stack development.',
   'R1-A1',
   3,
   3),

  ('22222222-2222-2222-2222-222222222202',
   'Laskar Pelangi',
   'Andrea Hirata',
   'Bentang Pustaka',
   2005,
   '978-979-1234-00-1',
   '11111111-1111-1111-1111-111111111102',
   'Novel fenomenal yang mengisahkan perjuangan sepuluh anak Belitung dalam menggapai mimpi di tengah keterbatasan. Karya Andrea Hirata yang telah diterjemahkan ke lebih dari 40 bahasa di dunia.',
   'R2-B3',
   2,
   4),

  ('22222222-2222-2222-2222-222222222203',
   'Sejarah Indonesia Modern 1200–2008',
   'M.C. Ricklefs',
   'Serambi Ilmu Semesta',
   2008,
   '978-979-1234-02-5',
   '11111111-1111-1111-1111-111111111103',
   'Karya sejarah komprehensif yang menelusuri perjalanan bangsa Indonesia dari masa kerajaan-kerajaan besar Nusantara hingga era reformasi. Referensi wajib bagi para pelajar dan pecinta sejarah.',
   'R3-C1',
   1,
   2),

  ('22222222-2222-2222-2222-222222222204',
   'Basis Data: Konsep dan Implementasi',
   'Kusrini & Andri Koniyo',
   'Graha Ilmu',
   2019,
   '978-979-1234-04-9',
   '11111111-1111-1111-1111-111111111101',
   'Buku teks basis data yang membahas secara mendalam konsep dasar database relasional, normalisasi, SQL, hingga implementasi menggunakan MySQL dan PostgreSQL. Dilengkapi latihan soal di setiap bab.',
   'R1-A4',
   4,
   5),

  ('22222222-2222-2222-2222-222222222205',
   'Kecerdasan Finansial',
   'Robert T. Kiyosaki (Terjemahan)',
   'Gramedia Pustaka Utama',
   2021,
   '978-979-1234-06-3',
   '11111111-1111-1111-1111-111111111104',
   'Edisi terbaru dari buku legendaris tentang kebebasan finansial. Membahas perbedaan mindset orang kaya dan miskin, strategi investasi, dan cara membangun aset untuk mencapai kebebasan finansial.',
   'R4-D2',
   2,
   3)

ON CONFLICT (isbn) DO NOTHING;


-- ============================================================
-- SEED: members (3 anggota contoh)
-- CATATAN: user_id dikosongkan karena belum ada user di auth.users
--          Isi user_id setelah user mendaftar via Supabase Auth
-- ============================================================
INSERT INTO members (id, user_id, name, nim, email, phone, address, status, member_since) VALUES

  ('33333333-3333-3333-3333-333333333301',
   NULL,
   'Ahmad Rizky Pratama',
   '2021010001',
   'ahmad.rizky@email.com',
   '08123456789',
   'Jl. Merdeka No. 15, Bandung, Jawa Barat 40111',
   'active',
   '2021-09-01'),

  ('33333333-3333-3333-3333-333333333302',
   NULL,
   'Siti Nurhaliza',
   '2020020045',
   'siti.nur@email.com',
   '08234567890',
   'Jl. Pahlawan No. 7, Surabaya, Jawa Timur 60111',
   'active',
   '2020-09-01'),

  ('33333333-3333-3333-3333-333333333303',
   NULL,
   'Dimas Aditya Nugroho',
   '2022030012',
   'dimas.aditya@email.com',
   '08345678901',
   'Jl. Sudirman No. 88, Jakarta Selatan 12190',
   'active',
   '2022-03-15')

ON CONFLICT (email) DO NOTHING;


-- ============================================================
-- SEED: loans (2 data peminjaman contoh)
-- ============================================================
-- Peminjaman 1: Ahmad sedang meminjam "Laskar Pelangi" (aktif)
INSERT INTO loans (id, book_id, member_id, loan_date, due_date, status, notes)
VALUES (
  '44444444-4444-4444-4444-444444444401',
  '22222222-2222-2222-2222-222222222202',  -- Laskar Pelangi
  '33333333-3333-3333-3333-333333333301',  -- Ahmad
  CURRENT_DATE - INTERVAL '3 days',
  CURRENT_DATE + INTERVAL '4 days',
  'active',
  'Peminjaman pertama'
)
ON CONFLICT DO NOTHING;

-- Peminjaman 2: Siti sudah mengembalikan "Basis Data" (returned)
INSERT INTO loans (id, book_id, member_id, loan_date, due_date, return_date, status, notes)
VALUES (
  '44444444-4444-4444-4444-444444444402',
  '22222222-2222-2222-2222-222222222204',  -- Basis Data
  '33333333-3333-3333-3333-333333333302',  -- Siti
  CURRENT_DATE - INTERVAL '10 days',
  CURRENT_DATE - INTERVAL '3 days',
  CURRENT_DATE - INTERVAL '4 days',
  'returned',
  'Dikembalikan tepat waktu'
)
ON CONFLICT DO NOTHING;

-- CATATAN: Trigger handle_loan_stock akan otomatis mengurangi stok
-- Jika seed ini dijalankan, stok 'Laskar Pelangi' akan berkurang 1 (dari 2 menjadi 1)
-- Stok 'Basis Data' tetap 4 (sudah dikembalikan)


-- ============================================================
-- SEED: reservations (1 contoh reservasi)
-- ============================================================
-- Dimas ingin meminjam "Laskar Pelangi" tapi stok sedang habis
INSERT INTO reservations (id, book_id, member_id, status, notes)
VALUES (
  '55555555-5555-5555-5555-555555555501',
  '22222222-2222-2222-2222-222222222202',  -- Laskar Pelangi
  '33333333-3333-3333-3333-333333333303',  -- Dimas
  'pending',
  'Reservasi menunggu pengembalian dari peminjam sebelumnya'
)
ON CONFLICT DO NOTHING;


-- ============================================================
-- VERIFIKASI SEED DATA
-- ============================================================
DO $$
DECLARE
  cat_count INT;
  book_count INT;
  member_count INT;
  loan_count INT;
  res_count INT;
BEGIN
  SELECT COUNT(*) INTO cat_count FROM book_categories;
  SELECT COUNT(*) INTO book_count FROM books;
  SELECT COUNT(*) INTO member_count FROM members;
  SELECT COUNT(*) INTO loan_count FROM loans;
  SELECT COUNT(*) INTO res_count FROM reservations;

  RAISE NOTICE '========================================';
  RAISE NOTICE 'SIPUS Seed Data berhasil dijalankan!';
  RAISE NOTICE '----------------------------------------';
  RAISE NOTICE 'Kategori       : % data', cat_count;
  RAISE NOTICE 'Buku           : % data', book_count;
  RAISE NOTICE 'Anggota        : % data', member_count;
  RAISE NOTICE 'Peminjaman     : % data', loan_count;
  RAISE NOTICE 'Reservasi      : % data', res_count;
  RAISE NOTICE '========================================';
END $$;
