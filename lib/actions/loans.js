'use server'

// lib/actions/loans.js
// Server Actions modul Peminjaman
// Akses: admin & librarian (requireStaff)

import { revalidatePath }             from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff }               from '@/lib/auth'

function supabase() {
  return createSupabaseServerClient()
}

// ── getLoans ──────────────────────────────────────────────────────────────────
/**
 * Daftar peminjaman dengan filter, search, dan pagination.
 *
 * @param {{
 *   search?:    string,   // nama anggota atau judul buku
 *   status?:    'all'|'active'|'overdue'|'returned'|'lost',
 *   page?:      number,
 *   pageSize?:  number,
 *   orderBy?:   string,
 *   ascending?: boolean,
 * }} params
 */
export async function getLoans({
  search    = '',
  status    = 'all',
  page      = 1,
  pageSize  = 10,
  orderBy   = 'created_at',
  ascending = false,
} = {}) {
  try {
    const sb = supabase()

    let query = sb
      .from('loans')
      .select(
        `id, loan_date, due_date, return_date, status, notes, created_at,
         members(id, name, nim, email),
         books(id, title, author, cover_url)`,
        { count: 'exact' }
      )

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    // Search by nama anggota atau judul buku lewat filter di sisi JS
    // (Supabase tidak mendukung ilike pada foreign table secara langsung)
    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    const { data, error, count } = await query
      .order(orderBy, { ascending })
      .range(from, to)

    if (error) throw error

    // Filter search di memori (hasil sudah terbatas pageSize)
    let filtered = data ?? []
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      filtered = filtered.filter(loan =>
        loan.members?.name?.toLowerCase().includes(q) ||
        loan.members?.nim?.toLowerCase().includes(q)  ||
        loan.books?.title?.toLowerCase().includes(q)
      )
    }

    return {
      data:       filtered,
      count:      count      ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getLoans]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getLoanById ───────────────────────────────────────────────────────────────
/**
 * Detail satu peminjaman beserta data member & buku lengkap.
 */
export async function getLoanById(id) {
  try {
    const { data, error } = await supabase()
      .from('loans')
      .select(
        `*, members(id, name, nim, email, phone, status),
             books(id, title, author, cover_url, isbn, publisher, rack_location)`
      )
      .eq('id', id)
      .single()

    if (error) throw error
    return { loan: data, error: null }
  } catch (err) {
    console.error('[getLoanById]', err.message)
    return { loan: null, error: err.message }
  }
}

// ── searchMembersForLoan ──────────────────────────────────────────────────────
/**
 * Autocomplete anggota untuk form peminjaman baru.
 * Hanya kembalikan anggota status 'active'.
 */
export async function searchMembersForLoan(query = '') {
  try {
    if (!query.trim()) return { data: [], error: null }

    const q   = query.trim()
    const { data, error } = await supabase()
      .from('members')
      .select('id, name, nim, email, phone, status')
      .eq('status', 'active')
      .or(`name.ilike.%${q}%,nim.ilike.%${q}%,email.ilike.%${q}%`)
      .limit(8)

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

// ── searchBooksForLoan ────────────────────────────────────────────────────────
/**
 * Autocomplete buku untuk form peminjaman baru.
 * Hanya buku dengan stok > 0.
 */
export async function searchBooksForLoan(query = '') {
  try {
    if (!query.trim()) return { data: [], error: null }

    const q = query.trim()
    const { data, error } = await supabase()
      .from('books')
      .select('id, title, author, cover_url, stock, rack_location')
      .gt('stock', 0)
      .or(`title.ilike.%${q}%,author.ilike.%${q}%,isbn.ilike.%${q}%`)
      .limit(8)

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

// ── createLoan ────────────────────────────────────────────────────────────────
/**
 * Proses peminjaman baru dengan validasi lengkap.
 *
 * Validasi:
 * 1. Anggota status 'active'
 * 2. Buku masih ada stok (stock > 0)
 * 3. Tidak ada denda belum lunas (opsional, bisa di-skip)
 * 4. Anggota tidak punya lebih dari 3 pinjaman aktif
 *
 * Setelah insert: kurangi stock buku -1.
 */
export async function createLoan({ member_id, book_id, loan_date, due_date, notes }) {
  try {
    await requireStaff()
    const sb = supabase()

    // ── Validasi paralel ─────────────────────────────────
    const [memberRes, bookRes, activeLoansRes, finesRes] = await Promise.all([
      sb.from('members').select('id, name, status').eq('id', member_id).single(),
      sb.from('books').select('id, title, stock').eq('id', book_id).single(),
      sb.from('loans')
        .select('id', { count: 'exact', head: true })
        .eq('member_id', member_id)
        .in('status', ['active', 'overdue']),
      sb.from('fines')
        .select('id', { count: 'exact', head: true })
        .eq('member_id', member_id)
        .eq('status', 'unpaid'),
    ])

    if (memberRes.error) throw new Error('Anggota tidak ditemukan.')
    if (bookRes.error)   throw new Error('Buku tidak ditemukan.')

    const member = memberRes.data
    const book   = bookRes.data

    if (member.status !== 'active') {
      return { data: null, error: `Anggota "${member.name}" tidak aktif (status: ${member.status}).` }
    }
    if (book.stock <= 0) {
      return { data: null, error: `Buku "${book.title}" stok habis.` }
    }
    // Baca batas pinjam dari settings (default 3 jika belum dimuat)
    let maxActiveLoans = 3
    try {
      const { getRuntimeSettings } = await import('@/lib/actions/settings')
      const s = await getRuntimeSettings()
      maxActiveLoans = s?.maxActiveLoans ?? 3
    } catch {}

    if ((activeLoansRes.count ?? 0) >= maxActiveLoans) {
      return { data: null, error: `${member.name} sudah memiliki ${activeLoansRes.count} peminjaman aktif (maks. ${maxActiveLoans}).` }
    }
    if ((finesRes.count ?? 0) > 0) {
      return { data: null, error: `${member.name} masih memiliki denda belum lunas. Lunasi dulu sebelum meminjam.` }
    }

    // ── Insert loan ──────────────────────────────────────
    const { data: loan, error: loanErr } = await sb
      .from('loans')
      .insert([{
        member_id,
        book_id,
        loan_date:   loan_date || new Date().toISOString().split('T')[0],
        due_date,
        return_date:  null,
        status:       'active',
        notes:        notes?.trim() || null,
        processed_by: null, // set by RLS context
      }])
      .select()
      .single()

    if (loanErr) throw loanErr

    // ── Kurangi stok buku ────────────────────────────────
    const { error: stockErr } = await sb
      .from('books')
      .update({ stock: book.stock - 1 })
      .eq('id', book_id)

    if (stockErr) {
      // Rollback loan
      await sb.from('loans').delete().eq('id', loan.id)
      throw stockErr
    }

    revalidatePath('/admin/loans')
    revalidatePath('/admin/books')
    return { data: loan, error: null }
  } catch (err) {
    console.error('[createLoan]', err.message)
    return { data: null, error: err.message }
  }
}

// ── updateLoanStatus ──────────────────────────────────────────────────────────
/**
 * Update status peminjaman.
 *
 * - 'returned' → set return_date = hari ini, kembalikan stok buku +1
 * - 'lost'     → tidak kembalikan stok (buku hilang)
 * - 'overdue'  → hanya update status (biasanya via cron)
 */
export async function updateLoanStatus(id, status, notes = '') {
  try {
    await requireStaff()
    const sb = supabase()

    const { data: existing, error: fetchErr } = await sb
      .from('loans')
      .select('id, book_id, status, return_date, books(stock)')
      .eq('id', id)
      .single()

    if (fetchErr) throw fetchErr

    // Cegah update jika sudah returned/lost
    if (['returned', 'lost'].includes(existing.status)) {
      return { success: false, error: 'Peminjaman ini sudah selesai.' }
    }

    const updatePayload = { status }
    if (notes?.trim()) updatePayload.notes = notes.trim()

    if (status === 'returned') {
      updatePayload.return_date = new Date().toISOString().split('T')[0]
    }

    const { error: updateErr } = await sb
      .from('loans')
      .update(updatePayload)
      .eq('id', id)

    if (updateErr) throw updateErr

    // Kembalikan stok hanya jika 'returned'
    if (status === 'returned') {
      await sb
        .from('books')
        .update({ stock: (existing.books?.stock ?? 0) + 1 })
        .eq('id', existing.book_id)
    }

    revalidatePath('/admin/loans')
    revalidatePath(`/admin/loans/${id}`)
    revalidatePath('/admin/books')
    return { success: true, error: null }
  } catch (err) {
    console.error('[updateLoanStatus]', err.message)
    return { success: false, error: err.message }
  }
}

// ── updateOverdueLoans ────────────────────────────────────────────────────────
/**
 * Tandai semua pinjaman aktif yang sudah melewati due_date sebagai 'overdue'.
 * Jalankan via cron (Next.js Route Handler GET /api/cron/loans-overdue)
 * atau panggil manual dari halaman admin.
 *
 * @returns {{ updated: number, error: string|null }}
 */
export async function updateOverdueLoans() {
  try {
    const sb    = supabase()
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await sb
      .from('loans')
      .update({ status: 'overdue' })
      .eq('status', 'active')
      .lt('due_date', today)
      .select('id')

    if (error) throw error

    const updated = data?.length ?? 0
    if (updated > 0) {
      revalidatePath('/admin/loans')
    }

    return { updated, error: null }
  } catch (err) {
    console.error('[updateOverdueLoans]', err.message)
    return { updated: 0, error: err.message }
  }
}

// ── getLoanStats ──────────────────────────────────────────────────────────────
/**
 * Hitung ringkasan status untuk tab counter.
 */
export async function getLoanStats() {
  try {
    const sb = supabase()
    const [all, active, overdue, returned, lost] = await Promise.all([
      sb.from('loans').select('id', { count: 'exact', head: true }),
      sb.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      sb.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
      sb.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'returned'),
      sb.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'lost'),
    ])
    return {
      all:      all.count      ?? 0,
      active:   active.count   ?? 0,
      overdue:  overdue.count  ?? 0,
      returned: returned.count ?? 0,
      lost:     lost.count     ?? 0,
      error:    null,
    }
  } catch (err) {
    return { all: 0, active: 0, overdue: 0, returned: 0, lost: 0, error: err.message }
  }
}
