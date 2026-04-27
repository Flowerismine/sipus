'use server'

// lib/actions/returns.js
// Server Actions modul Pengembalian Buku
// Akses: admin & librarian (requireStaff)

import { revalidatePath }                       from 'next/cache'
import { createSupabaseServerClient }           from '@/lib/supabase-server'
import { requireStaff }                         from '@/lib/auth'
import { checkAndActivateNextReservation }      from '@/lib/actions/reservations'

function supabase() {
  return createSupabaseServerClient()
}

// ── Konstanta denda (fallback jika settings belum dimuat) ─────────────────────

const DEFAULT_FINE_PER_DAY = 1_000   // Rp 1.000 / hari — override via app_settings

const DAMAGE_FINE = {
  baik:         0,
  rusak_ringan: 25_000,
  rusak_berat:  75_000,
  hilang:       150_000,
}

// Kondisi yang menyebabkan stok TIDAK dikembalikan
const NO_RESTOCK = new Set(['rusak_berat', 'hilang'])

// ── calculateFine ─────────────────────────────────────────────────────────────
/**
 * Hitung denda keterlambatan.
 *
 * @param {string} dueDate       - "YYYY-MM-DD" tanggal jatuh tempo
 * @param {string} returnDate    - "YYYY-MM-DD" tanggal pengembalian
 * @param {number} [finePerDay]  - Tarif denda/hari dari app_settings (default: 1000)
 * @returns {{ daysLate: number, lateFine: number }}
 */
export function calculateFine(dueDate, returnDate, finePerDay = DEFAULT_FINE_PER_DAY) {
  const due    = new Date(dueDate);    due.setHours(0, 0, 0, 0)
  const ret    = new Date(returnDate); ret.setHours(0, 0, 0, 0)
  const msDay  = 1000 * 60 * 60 * 24
  const daysLate = Math.max(0, Math.round((ret - due) / msDay))

  return {
    daysLate,
    lateFine: daysLate * finePerDay,
  }
}

// ── getActiveLoansByMember ────────────────────────────────────────────────────
/**
 * Ambil daftar buku yang sedang dipinjam anggota (status active | overdue).
 *
 * @param {string} memberIdentifier - member_id, NIM, atau nama (min 2 karakter)
 */
export async function getActiveLoansByMember(memberIdentifier) {
  try {
    const sb = supabase()
    const q  = memberIdentifier?.trim()
    if (!q) return { member: null, loans: [], error: null }

    // Coba cari member dulu
    const { data: members, error: mErr } = await sb
      .from('members')
      .select('id, name, nim, email, phone, status')
      .or(`id.eq.${q},nim.ilike.${q},name.ilike.%${q}%`)
      .limit(1)

    if (mErr) throw mErr
    if (!members?.length) return { member: null, loans: [], error: 'Anggota tidak ditemukan.' }

    const member = members[0]

    const { data: loans, error: lErr } = await sb
      .from('loans')
      .select(`
        id, loan_date, due_date, return_date, status, notes, created_at,
        books(id, title, author, cover_url, isbn, rack_location, stock)
      `)
      .eq('member_id', member.id)
      .in('status', ['active', 'overdue'])
      .order('due_date', { ascending: true })

    if (lErr) throw lErr

    return { member, loans: loans ?? [], error: null }
  } catch (err) {
    console.error('[getActiveLoansByMember]', err.message)
    return { member: null, loans: [], error: err.message }
  }
}

// ── processReturn ─────────────────────────────────────────────────────────────
/**
 * Proses pengembalian buku.
 *
 * Alur:
 * 1. Validasi loan masih aktif/overdue
 * 2. Hitung denda keterlambatan
 * 3. Update loans: return_date, status = 'returned'
 * 4. Update books.stock +1 (kecuali rusak_berat / hilang)
 * 5. Insert ke fines jika ada denda (terlambat + kerusakan)
 * 6. Aktivasi reservasi berikutnya (jika ada & stok tersedia)
 *
 * @param {string} loanId
 * @param {'baik'|'rusak_ringan'|'rusak_berat'|'hilang'} condition
 * @param {string} [returnDate] - "YYYY-MM-DD", default hari ini
 * @returns {{ success: boolean, fine: number, daysLate: number, error: string|null }}
 */
export async function processReturn(loanId, condition = 'baik', returnDate) {
  try {
    await requireStaff()
    const sb         = supabase()
    const today      = returnDate ?? new Date().toISOString().split('T')[0]

    // ── 0. Ambil konfigurasi denda dari app_settings ─────
    const { getRuntimeSettings } = await import('@/lib/actions/settings')
    const runtimeSettings = await getRuntimeSettings()
    const finePerDay = runtimeSettings?.finePerDay ?? DEFAULT_FINE_PER_DAY

    // ── 1. Ambil data loan ───────────────────────────────
    const { data: loan, error: lErr } = await sb
      .from('loans')
      .select(`
        id, member_id, book_id, loan_date, due_date, return_date, status,
        members(id, name, nim),
        books(id, title, stock)
      `)
      .eq('id', loanId)
      .single()

    if (lErr) throw lErr
    if (!loan) throw new Error('Data peminjaman tidak ditemukan.')

    if (!['active', 'overdue'].includes(loan.status)) {
      return { success: false, daysLate: 0, fine: 0, error: 'Buku ini sudah dikembalikan atau berstatus lain.' }
    }

    // ── 2. Hitung denda ──────────────────────────────────
    const { daysLate, lateFine } = calculateFine(loan.due_date, today, finePerDay)
    const damageFine = DAMAGE_FINE[condition] ?? 0
    const totalFine  = lateFine + damageFine

    // Status loan akhir
    const finalStatus = (condition === 'hilang') ? 'lost' : 'returned'

    // ── 3. Update loan ───────────────────────────────────
    const { error: updateErr } = await sb
      .from('loans')
      .update({
        return_date: today,
        status:      finalStatus,
      })
      .eq('id', loanId)

    if (updateErr) throw updateErr

    // ── 4. Update stok buku ──────────────────────────────
    const shouldRestock = !NO_RESTOCK.has(condition)
    let newStock = loan.books?.stock ?? 0

    if (shouldRestock) {
      newStock = newStock + 1
      const { error: stockErr } = await sb
        .from('books')
        .update({ stock: newStock })
        .eq('id', loan.book_id)

      if (stockErr) throw stockErr
    }

    // ── 5. Insert denda ──────────────────────────────────
    if (totalFine > 0) {
      const fineRows = []

      if (lateFine > 0) {
        fineRows.push({
          loan_id:   loanId,
          member_id: loan.member_id,
          book_id:   loan.book_id,
          amount:    lateFine,
          reason:    `Keterlambatan ${daysLate} hari`,
          fine_type: 'late_return',
          status:    'unpaid',
        })
      }

      if (damageFine > 0) {
        const damageLabel = {
          rusak_ringan: 'Kerusakan ringan',
          rusak_berat:  'Kerusakan berat',
          hilang:       'Buku hilang',
        }[condition] ?? 'Kerusakan'

        fineRows.push({
          loan_id:   loanId,
          member_id: loan.member_id,
          book_id:   loan.book_id,
          amount:    damageFine,
          reason:    damageLabel,
          fine_type: 'damage',
          status:    'unpaid',
        })
      }

      const { error: fineErr } = await sb.from('fines').insert(fineRows)
      if (fineErr) throw fineErr
    }

    // ── 6. Aktivasi reservasi berikutnya ─────────────────
    if (shouldRestock && newStock > 0) {
      await checkAndActivateNextReservation(loan.book_id)
    }

    // ── Revalidate ───────────────────────────────────────
    revalidatePath('/admin/returns')
    revalidatePath('/admin/returns/history')
    revalidatePath('/admin/loans')
    revalidatePath('/admin/books')

    return {
      success:  true,
      daysLate,
      lateFine,
      damageFine,
      totalFine,
      error: null,
    }
  } catch (err) {
    console.error('[processReturn]', err.message)
    return { success: false, daysLate: 0, lateFine: 0, damageFine: 0, totalFine: 0, error: err.message }
  }
}

// ── getReturnHistory ──────────────────────────────────────────────────────────
/**
 * Riwayat pengembalian dengan filter tanggal.
 *
 * @param {{
 *   date?:     string,  // "YYYY-MM-DD", default hari ini
 *   dateFrom?: string,
 *   dateTo?:   string,
 *   search?:   string,
 *   page?:     number,
 *   pageSize?: number,
 * }} params
 */
export async function getReturnHistory({
  date,
  dateFrom,
  dateTo,
  search    = '',
  page      = 1,
  pageSize  = 15,
} = {}) {
  try {
    const sb    = supabase()
    const today = new Date().toISOString().split('T')[0]
    const from  = (page - 1) * pageSize
    const to    = from + pageSize - 1

    let query = sb
      .from('loans')
      .select(`
        id, loan_date, due_date, return_date, status, notes, created_at,
        members(id, name, nim, email),
        books(id, title, author, cover_url),
        fines(id, amount, reason, fine_type, status)
      `, { count: 'exact' })
      .in('status', ['returned', 'lost'])
      .not('return_date', 'is', null)

    // Filter tanggal
    if (dateFrom && dateTo) {
      query = query.gte('return_date', dateFrom).lte('return_date', dateTo)
    } else if (date) {
      query = query.eq('return_date', date)
    } else {
      query = query.eq('return_date', today)
    }

    const { data, error, count } = await query
      .order('return_date', { ascending: false })
      .order('created_at',  { ascending: false })
      .range(from, to)

    if (error) throw error

    let filtered = data ?? []
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      filtered = filtered.filter(l =>
        l.members?.name?.toLowerCase().includes(q)  ||
        l.members?.nim?.toLowerCase().includes(q)   ||
        l.books?.title?.toLowerCase().includes(q)
      )
    }

    return {
      data:       filtered,
      count:      count ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getReturnHistory]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getReturnStats ────────────────────────────────────────────────────────────
/**
 * Statistik pengembalian hari ini.
 */
export async function getReturnStats() {
  try {
    const sb    = supabase()
    const today = new Date().toISOString().split('T')[0]

    const [todayAll, todayLate, todayFines] = await Promise.all([
      sb.from('loans')
        .select('id', { count: 'exact', head: true })
        .in('status', ['returned', 'lost'])
        .eq('return_date', today),
      sb.from('loans')
        .select('id', { count: 'exact', head: true })
        .in('status', ['returned', 'lost'])
        .eq('return_date', today)
        .not('return_date', 'is', null)
        // keterlambatan: return_date > due_date
        .filter('return_date', 'gt', 'due_date'),
      sb.from('fines')
        .select('amount')
        .eq('status', 'unpaid'),
    ])

    const totalUnpaidFines = (todayFines.data ?? []).reduce((s, f) => s + (f.amount ?? 0), 0)

    return {
      returnedToday:   todayAll.count   ?? 0,
      lateReturnToday: todayLate.count  ?? 0,
      totalUnpaidFines,
      error: null,
    }
  } catch (err) {
    console.error('[getReturnStats]', err.message)
    return { returnedToday: 0, lateReturnToday: 0, totalUnpaidFines: 0, error: err.message }
  }
}
