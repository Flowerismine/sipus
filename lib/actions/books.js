'use server'

// lib/actions/books.js
// Server Actions CRUD Buku — dipakai langsung di Server & Client Components
// Semua mutasi divalidasi di server (tidak bisa dibypass dari client)

import { revalidatePath }            from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff }              from '@/lib/auth'

// ── Helper internal ───────────────────────────────────────────────────────────

function supabase() {
  return createSupabaseServerClient()
}

/** Bersihkan nilai kosong agar tidak tersimpan sebagai string kosong */
function sanitize(data) {
  const clean = { ...data }
  for (const key of Object.keys(clean)) {
    if (clean[key] === '' || clean[key] === null || clean[key] === undefined) {
      clean[key] = null
    }
  }
  // year & total_stock harus number
  if (clean.year)        clean.year        = Number(clean.year)
  if (clean.total_stock) clean.total_stock = Number(clean.total_stock)
  return clean
}

// ── getBooks ──────────────────────────────────────────────────────────────────
/**
 * Ambil daftar buku dengan filter & pagination.
 *
 * @param {{
 *   search?:      string,
 *   category?:    string,     // nilai kategori (string, bukan uuid)
 *   status?:      'all'|'available'|'empty',
 *   page?:        number,
 *   pageSize?:    number,
 *   orderBy?:     string,
 *   ascending?:   boolean,
 * }} params
 * @returns {{ data: object[], count: number, totalPages: number, error: string|null }}
 */
export async function getBooks({
  search    = '',
  category  = '',
  status    = 'all',
  page      = 1,
  pageSize  = 10,
  orderBy   = 'created_at',
  ascending = false,
} = {}) {
  try {
    const sb = supabase()
    let query = sb
      .from('books')
      .select('id, title, author, publisher, year, isbn, category_id, book_categories(id,name), cover_url, rack_location, stock, total_stock, created_at', { count: 'exact' })

    // ── Filter search ──────────────────────────────────────
    if (search.trim()) {
      query = query.or(
        `title.ilike.%${search.trim()}%,author.ilike.%${search.trim()}%,isbn.ilike.%${search.trim()}%`
      )
    }

    // ── Filter kategori ────────────────────────────────────
    if (category) {
      query = query.eq('category_id', category)
    }

    // ── Filter status stok ─────────────────────────────────
    if (status === 'available') query = query.gt('stock', 0)
    if (status === 'empty')     query = query.eq('stock', 0)

    // ── Urutan & paginasi ──────────────────────────────────
    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    const { data, error, count } = await query
      .order(orderBy, { ascending })
      .range(from, to)

    if (error) throw error

    return {
      data:       data  ?? [],
      count:      count ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getBooks]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getBookById ───────────────────────────────────────────────────────────────
/**
 * Ambil satu buku beserta riwayat peminjaman (5 terbaru).
 *
 * @param {string} id
 * @returns {{ book: object|null, loans: object[], error: string|null }}
 */
export async function getBookById(id) {
  try {
    const sb = supabase()

    const [bookRes, loansRes] = await Promise.all([
      sb.from('books')
        .select('*')
        .eq('id', id)
        .single(),

      sb.from('loans')
        .select('id, status, loan_date, due_date, return_date, members(name, nim)')
        .eq('book_id', id)
        .order('loan_date', { ascending: false })
        .limit(10),
    ])

    if (bookRes.error) throw bookRes.error

    return {
      book:  bookRes.data  ?? null,
      loans: loansRes.data ?? [],
      error: null,
    }
  } catch (err) {
    console.error('[getBookById]', err.message)
    return { book: null, loans: [], error: err.message }
  }
}

// ── getCategories ─────────────────────────────────────────────────────────────
/**
 * Ambil daftar kategori unik dari tabel books.
 * (Kolom category adalah plain string, bukan FK ke tabel terpisah)
 */
export async function getCategories() {
  try {
    const { data, error } = await supabase()
      .from('book_categories')
      .select('id, name, description')
      .order('name')

    if (error) throw error

    return { data: data ?? [], error: null }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

// ── createBook ────────────────────────────────────────────────────────────────
/**
 * Tambah buku baru. Hanya staff (admin/librarian).
 *
 * @param {object} formData  — data dari BookForm
 * @returns {{ data: object|null, error: string|null }}
 */
export async function createBook(formData) {
  try {
    await requireStaff()

    const payload = sanitize({
      ...formData,
      // Saat buat baru, stock = total_stock
      stock: Number(formData.total_stock) || 1,
    })

    const { data, error } = await supabase()
      .from('books')
      .insert([payload])
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/books')
    return { data, error: null }
  } catch (err) {
    console.error('[createBook]', err.message)
    return { data: null, error: err.message }
  }
}

// ── updateBook ────────────────────────────────────────────────────────────────
/**
 * Update data buku. Hanya staff.
 * Jika total_stock berubah, delta akan diterapkan ke stock juga.
 *
 * @param {string} id
 * @param {object} formData
 * @returns {{ data: object|null, error: string|null }}
 */
export async function updateBook(id, formData) {
  try {
    await requireStaff()
    const sb = supabase()

    // Ambil data lama untuk hitung delta stok
    const { data: existing, error: fetchErr } = await sb
      .from('books')
      .select('stock, total_stock')
      .eq('id', id)
      .single()

    if (fetchErr) throw fetchErr

    const newTotal = Number(formData.total_stock) || existing.total_stock
    const delta    = newTotal - existing.total_stock
    const newStock = Math.max(0, existing.stock + delta)

    const payload = sanitize({
      ...formData,
      total_stock: newTotal,
      stock:       newStock,
    })
    // Hapus field yang tidak perlu diupdate
    delete payload.id
    delete payload.created_at

    const { data, error } = await sb
      .from('books')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/books')
    revalidatePath(`/admin/books/${id}`)
    return { data, error: null }
  } catch (err) {
    console.error('[updateBook]', err.message)
    return { data: null, error: err.message }
  }
}

// ── deleteBook ────────────────────────────────────────────────────────────────
/**
 * Hapus buku. Hanya admin. Gagal jika ada peminjaman aktif.
 *
 * @param {string} id
 * @returns {{ success: boolean, error: string|null }}
 */
export async function deleteBook(id) {
  try {
    const { role } = await requireStaff()
    if (role !== 'admin') {
      return { success: false, error: 'Hanya admin yang dapat menghapus buku.' }
    }

    const sb = supabase()

    // Cek peminjaman aktif
    const { count } = await sb
      .from('loans')
      .select('id', { count: 'exact', head: true })
      .eq('book_id', id)
      .in('status', ['active', 'overdue'])

    if (count > 0) {
      return {
        success: false,
        error: `Tidak dapat menghapus — ada ${count} peminjaman aktif untuk buku ini.`,
      }
    }

    const { error } = await sb.from('books').delete().eq('id', id)
    if (error) throw error

    revalidatePath('/admin/books')
    return { success: true, error: null }
  } catch (err) {
    console.error('[deleteBook]', err.message)
    return { success: false, error: err.message }
  }
}
