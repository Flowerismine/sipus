// ============================================================
// lib/constants.js
// Konstanta Aplikasi SIPUS
// ============================================================

// ============================================================
// ROLES - Peran pengguna dalam sistem
// ============================================================
export const ROLES = {
  ADMIN: 'admin',       // Administrator sistem (akses penuh)
  LIBRARIAN: 'librarian', // Pustakawan (kelola koleksi & peminjaman)
  MEMBER: 'member',     // Anggota perpustakaan (hanya lihat & pinjam)
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.LIBRARIAN]: 'Pustakawan',
  [ROLES.MEMBER]: 'Anggota',
}

// ============================================================
// LOAN_STATUS - Status peminjaman buku
// ============================================================
export const LOAN_STATUS = {
  ACTIVE: 'active',         // Sedang dipinjam
  RETURNED: 'returned',     // Sudah dikembalikan
  OVERDUE: 'overdue',       // Terlambat dikembalikan
  LOST: 'lost',             // Buku hilang
}

export const LOAN_STATUS_LABELS = {
  [LOAN_STATUS.ACTIVE]: 'Dipinjam',
  [LOAN_STATUS.RETURNED]: 'Dikembalikan',
  [LOAN_STATUS.OVERDUE]: 'Terlambat',
  [LOAN_STATUS.LOST]: 'Hilang',
}

export const LOAN_STATUS_COLORS = {
  [LOAN_STATUS.ACTIVE]: 'blue',
  [LOAN_STATUS.RETURNED]: 'green',
  [LOAN_STATUS.OVERDUE]: 'red',
  [LOAN_STATUS.LOST]: 'gray',
}

// ============================================================
// FINE_STATUS - Status denda
// ============================================================
export const FINE_STATUS = {
  UNPAID: 'unpaid',     // Belum dibayar
  PAID: 'paid',         // Sudah dibayar
  WAIVED: 'waived',     // Dibebaskan (oleh admin)
}

export const FINE_STATUS_LABELS = {
  [FINE_STATUS.UNPAID]: 'Belum Dibayar',
  [FINE_STATUS.PAID]: 'Lunas',
  [FINE_STATUS.WAIVED]: 'Dibebaskan',
}

export const FINE_STATUS_COLORS = {
  [FINE_STATUS.UNPAID]: 'red',
  [FINE_STATUS.PAID]: 'green',
  [FINE_STATUS.WAIVED]: 'gray',
}

// ============================================================
// MEMBER_STATUS - Status keanggotaan
// ============================================================
export const MEMBER_STATUS = {
  ACTIVE:    'active',    // Anggota aktif
  INACTIVE:  'inactive',  // Tidak aktif
  BLOCKED:   'blocked',   // Diblokir karena denda belum lunas
  SUSPENDED: 'suspended', // Ditangguhkan oleh admin
  EXPIRED:   'expired',   // Masa keanggotaan habis
}

export const MEMBER_STATUS_LABELS = {
  [MEMBER_STATUS.ACTIVE]:    'Aktif',
  [MEMBER_STATUS.INACTIVE]:  'Tidak Aktif',
  [MEMBER_STATUS.BLOCKED]:   'Diblokir',
  [MEMBER_STATUS.SUSPENDED]: 'Ditangguhkan',
  [MEMBER_STATUS.EXPIRED]:   'Kedaluwarsa',
}

export const MEMBER_STATUS_COLORS = {
  [MEMBER_STATUS.ACTIVE]:    'green',
  [MEMBER_STATUS.INACTIVE]:  'gray',
  [MEMBER_STATUS.BLOCKED]:   'red',
  [MEMBER_STATUS.SUSPENDED]: 'orange',
  [MEMBER_STATUS.EXPIRED]:   'yellow',
}

// ============================================================
// RESERVATION_STATUS - Status reservasi buku
// ============================================================
export const RESERVATION_STATUS = {
  PENDING: 'pending',       // Menunggu
  READY: 'ready',           // Buku siap diambil
  FULFILLED: 'fulfilled',   // Sudah diambil/dipinjam
  CANCELLED: 'cancelled',   // Dibatalkan
  EXPIRED: 'expired',       // Kadaluarsa (tidak diambil tepat waktu)
}

export const RESERVATION_STATUS_LABELS = {
  [RESERVATION_STATUS.PENDING]: 'Menunggu',
  [RESERVATION_STATUS.READY]: 'Siap Diambil',
  [RESERVATION_STATUS.FULFILLED]: 'Terpenuhi',
  [RESERVATION_STATUS.CANCELLED]: 'Dibatalkan',
  [RESERVATION_STATUS.EXPIRED]: 'Kadaluarsa',
}

// ============================================================
// BOOK_CATEGORIES - Kategori buku default
// ============================================================
export const BOOK_CATEGORIES = [
  'Fiksi',
  'Non-Fiksi',
  'Sains & Teknologi',
  'Matematika',
  'Sejarah',
  'Biografi',
  'Filsafat',
  'Agama',
  'Hukum',
  'Ekonomi',
  'Kesehatan',
  'Seni & Budaya',
  'Bahasa & Sastra',
  'Pendidikan',
  'Ensiklopedia',
  'Referensi',
]

// ============================================================
// PAGINATION
// ============================================================
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [10, 25, 50, 100],
}

// ============================================================
// FINE SETTINGS (default — digunakan sebagai fallback)
// Nilai aktual diambil dari tabel app_settings di Supabase
// via getRuntimeSettings() di lib/actions/settings.js
//
// Prioritas:
//   1. app_settings (database) — diset via halaman /admin/settings
//   2. Environment variables   — NEXT_PUBLIC_FINE_PER_DAY, dll
//   3. Nilai hardcoded di bawah
// ============================================================
export const FINE_SETTINGS = {
  PER_DAY:                 Number(process.env.NEXT_PUBLIC_FINE_PER_DAY)              || 1000,
  MAX_LOAN_DAYS:           Number(process.env.NEXT_PUBLIC_MAX_LOAN_DAYS)             || 7,
  MAX_ACTIVE_LOANS:        Number(process.env.NEXT_PUBLIC_MAX_ACTIVE_LOANS)          || 3,
  RESERVATION_EXPIRE_DAYS: Number(process.env.NEXT_PUBLIC_RESERVATION_EXPIRE_DAYS)   || 3,
  MAX_FINE_AMOUNT:         Number(process.env.NEXT_PUBLIC_MAX_FINE_AMOUNT)           || 50000,
}

/**
 * Buat instance FINE_SETTINGS dari nilai yang diambil database.
 * Gunakan di Server Components setelah memanggil getRuntimeSettings().
 *
 * @param {Awaited<ReturnType<import('./actions/settings').getRuntimeSettings>>} runtimeSettings
 */
export function makeFineSettings(runtimeSettings) {
  return {
    PER_DAY:                 runtimeSettings.finePerDay             ?? FINE_SETTINGS.PER_DAY,
    MAX_LOAN_DAYS:           runtimeSettings.maxLoanDays            ?? FINE_SETTINGS.MAX_LOAN_DAYS,
    MAX_ACTIVE_LOANS:        runtimeSettings.maxActiveLoans         ?? FINE_SETTINGS.MAX_ACTIVE_LOANS,
    RESERVATION_EXPIRE_DAYS: runtimeSettings.reservationExpireDays  ?? FINE_SETTINGS.RESERVATION_EXPIRE_DAYS,
    MAX_FINE_AMOUNT:         runtimeSettings.maxFineAmount          ?? FINE_SETTINGS.MAX_FINE_AMOUNT,
  }
}

// ============================================================
// NAVIGATION - Sidebar menu items
// Catatan: Sidebar.jsx menggunakan ADMIN_NAV / MEMBER_NAV lokal.
// NAV_ITEMS di sini sebagai referensi terpusat (tidak dipakai langsung).
// ============================================================
export const NAV_ITEMS = [
  {
    label: 'Dashboard Admin',
    href: '/admin',
    icon: 'LayoutDashboard',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Dashboard Member',
    href: '/member',            // ← BENAR: /member bukan /dashboard/member
    icon: 'LayoutDashboard',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Koleksi Buku',
    href: '/admin/books',
    icon: 'BookOpen',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Katalog Buku (OPAC)',
    href: '/catalog',
    icon: 'BookOpen',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Anggota',
    href: '/admin/members',
    icon: 'Users',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Peminjaman',
    href: '/admin/loans',
    icon: 'BookMarked',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Pengembalian',
    href: '/admin/returns',
    icon: 'RotateCcw',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Denda',
    href: '/admin/fines',
    icon: 'Receipt',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Reservasi',
    href: '/admin/reservations',
    icon: 'CalendarCheck',
    roles: [ROLES.ADMIN, ROLES.LIBRARIAN],
  },
  {
    label: 'Riwayat Pinjam',
    href: '/member/history',
    icon: 'History',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Denda Saya',
    href: '/member/fines',
    icon: 'Receipt',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Reservasi Saya',
    href: '/member/reservations',
    icon: 'CalendarCheck',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Profil Saya',
    href: '/member/profile',
    icon: 'User',
    roles: [ROLES.MEMBER],
  },
  {
    label: 'Laporan',
    href: '/admin/reports',
    icon: 'BarChart3',
    roles: [ROLES.ADMIN],
  },
]

// ============================================================
// DATE FORMATS
// ============================================================
export const DATE_FORMATS = {
  DISPLAY: 'dd MMMM yyyy',
  DISPLAY_WITH_TIME: 'dd MMMM yyyy, HH:mm',
  SHORT: 'dd/MM/yyyy',
  ISO: 'yyyy-MM-dd',
}

// ============================================================
// LOCAL STORAGE KEYS
// ============================================================
export const STORAGE_KEYS = {
  THEME: 'sipus-theme',
  SIDEBAR_COLLAPSED: 'sipus-sidebar-collapsed',
  TABLE_PAGE_SIZE: 'sipus-table-page-size',
}
