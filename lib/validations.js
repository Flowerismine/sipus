// lib/validations.js
// Skema validasi terpusat menggunakan Zod
// Digunakan bersama react-hook-form + @hookform/resolvers/zod

import { z } from 'zod'

const currentYear = new Date().getFullYear()

// ── Books ────────────────────────────────────────────────────
export const bookSchema = z.object({
  title:         z.string().min(1, 'Judul wajib diisi').max(500, 'Judul terlalu panjang'),
  author:        z.string().min(1, 'Penulis wajib diisi').max(300),
  publisher:     z.string().max(300).optional().or(z.literal('')),
  year:          z.coerce
                   .number({ invalid_type_error: 'Masukkan tahun yang valid' })
                   .min(1000, 'Tahun tidak valid')
                   .max(currentYear + 1, `Tahun maksimal ${currentYear + 1}`)
                   .optional()
                   .or(z.literal('')),
  isbn:          z.string()
                   .max(20)
                   .refine(v => !v || /^[0-9-]{10,17}$/.test(v.replace(/\s/g, '')), 'Format ISBN tidak valid')
                   .optional()
                   .or(z.literal('')),
  category_id:   z.string().uuid('Pilih kategori yang valid').optional().or(z.literal('')),
  description:   z.string().max(2000, 'Deskripsi terlalu panjang').optional().or(z.literal('')),
  rack_location: z.string().max(50).optional().or(z.literal('')),
  total_stock:   z.coerce.number({ invalid_type_error: 'Masukkan angka' })
                   .min(1, 'Minimal 1 eksemplar')
                   .max(9999, 'Stok terlalu besar'),
  cover_url:     z.string().url('URL sampul tidak valid').optional().or(z.literal('')),
})

// ── Members ──────────────────────────────────────────────────
export const memberSchema = z.object({
  name:         z.string().min(2, 'Nama minimal 2 karakter').max(200),
  nim:          z.string().max(50, 'NIM terlalu panjang').optional().or(z.literal('')),
  email:        z.string().email('Format email tidak valid').max(200),
  phone:        z.string()
                  .max(20)
                  .refine(v => !v || /^[0-9+\-\s()]{8,20}$/.test(v), 'Format nomor telepon tidak valid')
                  .optional()
                  .or(z.literal('')),
  address:      z.string().max(500).optional().or(z.literal('')),
  status:       z.enum(['active', 'inactive', 'suspended', 'expired'], {
                  errorMap: () => ({ message: 'Status tidak valid' }),
                }),
  member_since: z.string().min(1, 'Tanggal keanggotaan wajib diisi'),
})

// ── Auth ─────────────────────────────────────────────────────
export const loginSchema = z.object({
  email:    z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
})

export const registerSchema = z.object({
  name:            z.string().min(2, 'Nama minimal 2 karakter').max(200),
  nim:             z.string().max(50).optional().or(z.literal('')),
  email:           z.string().email('Format email tidak valid'),
  password:        z.string()
                     .min(8, 'Password minimal 8 karakter')
                     .regex(/[A-Z]/, 'Harus ada 1 huruf kapital')
                     .regex(/[0-9]/, 'Harus ada 1 angka'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
})

// ── Loans ────────────────────────────────────────────────────
export const loanSchema = z.object({
  book_id:   z.string().uuid('Pilih buku yang valid'),
  member_id: z.string().uuid('Pilih anggota yang valid'),
  notes:     z.string().max(500).optional().or(z.literal('')),
})

// ── Fines ────────────────────────────────────────────────────
export const fineSchema = z.object({
  loan_id:   z.string().uuid('Referensi peminjaman tidak valid'),
  member_id: z.string().uuid('Referensi anggota tidak valid'),
  amount:    z.coerce.number({ invalid_type_error: 'Masukkan jumlah denda' })
               .min(1, 'Jumlah denda minimal Rp 1')
               .max(99_999_999, 'Jumlah terlalu besar'),
  reason:    z.string().min(3, 'Alasan wajib diisi').max(500),
})

// ── Reservations ─────────────────────────────────────────────
export const reservationSchema = z.object({
  book_id:   z.string().uuid('Pilih buku yang valid'),
  member_id: z.string().uuid('Pilih anggota yang valid'),
  notes:     z.string().max(500).optional().or(z.literal('')),
})

// ── Password Change ──────────────────────────────────────────
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Masukkan password saat ini'),
  newPassword:     z.string()
                     .min(8, 'Password baru minimal 8 karakter')
                     .regex(/[A-Z]/, 'Harus ada 1 huruf kapital')
                     .regex(/[0-9]/, 'Harus ada 1 angka'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
})
