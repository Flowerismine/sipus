// ============================================================
// types/index.js
// JSDoc Type Definitions untuk SIPUS
// (Gunakan sebagai referensi struktur data)
// ============================================================

/**
 * @typedef {Object} Book
 * @property {string} id - UUID
 * @property {string} title - Judul buku
 * @property {string} author - Nama penulis
 * @property {string|null} publisher - Nama penerbit
 * @property {number|null} year - Tahun terbit
 * @property {string|null} isbn - ISBN buku
 * @property {string|null} category_id - UUID kategori
 * @property {string|null} description - Deskripsi buku
 * @property {string|null} cover_url - URL gambar sampul
 * @property {string|null} rack_location - Lokasi rak, contoh: R1-A3
 * @property {number} stock - Stok tersedia saat ini
 * @property {number} total_stock - Total eksemplar
 * @property {string} created_at - ISO timestamp
 * @property {string} updated_at - ISO timestamp
 * @property {BookCategory|null} [book_categories] - Join dengan kategori
 */

/**
 * @typedef {Object} BookCategory
 * @property {string} id - UUID
 * @property {string} name - Nama kategori
 * @property {string|null} description - Deskripsi kategori
 * @property {string} created_at - ISO timestamp
 */

/**
 * @typedef {Object} Member
 * @property {string} id - UUID
 * @property {string|null} user_id - UUID referensi auth.users
 * @property {string} name - Nama lengkap
 * @property {string|null} nim - Nomor Induk Mahasiswa
 * @property {string} email - Email
 * @property {string|null} phone - Nomor telepon
 * @property {string|null} address - Alamat
 * @property {'active'|'inactive'|'suspended'|'expired'} status - Status anggota
 * @property {string} member_since - Tanggal bergabung (ISO date)
 * @property {string|null} photo_url - URL foto
 * @property {string} created_at - ISO timestamp
 * @property {string} updated_at - ISO timestamp
 */

/**
 * @typedef {Object} Loan
 * @property {string} id - UUID
 * @property {string} book_id - UUID buku
 * @property {string} member_id - UUID anggota
 * @property {string} loan_date - Tanggal peminjaman (ISO date)
 * @property {string} due_date - Batas pengembalian (ISO date)
 * @property {string|null} return_date - Tanggal dikembalikan (ISO date)
 * @property {'active'|'returned'|'overdue'|'lost'} status - Status pinjaman
 * @property {string|null} notes - Catatan
 * @property {string|null} processed_by - UUID pustakawan
 * @property {string} created_at - ISO timestamp
 * @property {string} updated_at - ISO timestamp
 * @property {Book|null} [books] - Join dengan buku
 * @property {Member|null} [members] - Join dengan anggota
 */

/**
 * @typedef {Object} Fine
 * @property {string} id - UUID
 * @property {string} loan_id - UUID peminjaman
 * @property {string} member_id - UUID anggota
 * @property {number} amount - Jumlah denda (Rupiah)
 * @property {string} reason - Alasan denda
 * @property {'unpaid'|'paid'|'waived'} status - Status pembayaran
 * @property {string|null} paid_at - Waktu pembayaran (ISO timestamp)
 * @property {string|null} waived_by - UUID admin yang membebaskan
 * @property {string|null} waived_at - Waktu pembebasan (ISO timestamp)
 * @property {string|null} waived_note - Catatan pembebasan
 * @property {string} created_at - ISO timestamp
 */

/**
 * @typedef {Object} Reservation
 * @property {string} id - UUID
 * @property {string} book_id - UUID buku
 * @property {string} member_id - UUID anggota
 * @property {string} reserved_at - Waktu reservasi (ISO timestamp)
 * @property {string} expires_at - Batas waktu pengambilan (ISO timestamp)
 * @property {'pending'|'ready'|'fulfilled'|'cancelled'|'expired'} status
 * @property {number} queue_number - Nomor antrian
 * @property {string|null} notes - Catatan
 * @property {string} created_at - ISO timestamp
 * @property {Book|null} [books] - Join dengan buku
 * @property {Member|null} [members] - Join dengan anggota
 */

/**
 * @typedef {Object} DashboardStats
 * @property {number} total_books - Total judul buku
 * @property {number} total_copies - Total eksemplar
 * @property {number} active_members - Anggota aktif
 * @property {number} active_loans - Sedang dipinjam
 * @property {number} overdue_loans - Terlambat dikembalikan
 * @property {number} total_unpaid_fines - Total denda belum dibayar
 * @property {number} active_reservations - Reservasi aktif
 */

/**
 * @typedef {Object} PaginationOptions
 * @property {number} page - Halaman saat ini (1-based)
 * @property {number} pageSize - Jumlah item per halaman
 * @property {string} [sortBy] - Kolom untuk sort
 * @property {'asc'|'desc'} [sortOrder] - Arah sort
 * @property {string} [search] - Query pencarian
 */

/**
 * @typedef {Object} PaginatedResult
 * @property {Array} data - Data hasil query
 * @property {number} count - Total data
 * @property {number} page - Halaman saat ini
 * @property {number} pageSize - Ukuran halaman
 * @property {number} totalPages - Total halaman
 */

export {}
