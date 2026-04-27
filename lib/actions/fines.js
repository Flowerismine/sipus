'use server'

// lib/actions/fines.js
// Server Actions modul Denda (Fines)
// Akses: admin & librarian (requireStaff)

import { revalidatePath }             from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff }               from '@/lib/auth'

function supabase() {
  return createSupabaseServerClient()
}

// ── Selectors ─────────────────────────────────────────────────────────────────

const FINE_SELECT = `
  id, loan_id, member_id, amount, reason, fine_type, status, paid_at,
  payment_method, payment_note, created_at,
  members(id, name, nim, email, phone, status),
  loans(
    id, loan_date, due_date, return_date, status,
    books(id, title, author, cover_url)
  )
`

// ── getFines ──────────────────────────────────────────────────────────────────
/**
 * Daftar denda dengan filter status, search, dan pagination.
 *
 * @param {{
 *   status?:   'all'|'unpaid'|'paid',
 *   search?:   string,
 *   page?:     number,
 *   pageSize?: number,
 * }} params
 */
export async function getFines({
  status   = 'all',
  search   = '',
  page     = 1,
  pageSize = 12,
} = {}) {
  try {
    const sb   = supabase()
    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    let query = sb
      .from('fines')
      .select(FINE_SELECT, { count: 'exact' })

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw error

    // Search di memori (nama / NIM / judul buku)
    let filtered = data ?? []
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      filtered = filtered.filter(f =>
        f.members?.name?.toLowerCase().includes(q) ||
        f.members?.nim?.toLowerCase().includes(q)  ||
        f.loans?.books?.title?.toLowerCase().includes(q)
      )
    }

    return {
      data:       filtered,
      count:      count      ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getFines]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getFineById ───────────────────────────────────────────────────────────────
/**
 * Detail satu denda lengkap dengan data member & buku.
 */
export async function getFineById(id) {
  try {
    const { data, error } = await supabase()
      .from('fines')
      .select(FINE_SELECT)
      .eq('id', id)
      .single()

    if (error) throw error
    return { fine: data, error: null }
  } catch (err) {
    console.error('[getFineById]', err.message)
    return { fine: null, error: err.message }
  }
}

// ── getMemberFines ────────────────────────────────────────────────────────────
/**
 * Semua denda milik satu anggota.
 */
export async function getMemberFines(memberId) {
  try {
    const { data, error } = await supabase()
      .from('fines')
      .select(FINE_SELECT)
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    console.error('[getMemberFines]', err.message)
    return { data: [], error: err.message }
  }
}

// ── getFineStats ──────────────────────────────────────────────────────────────
/**
 * Statistik ringkasan untuk header halaman.
 */
export async function getFineStats() {
  try {
    const sb = supabase()

    const [unpaidCount, paidCount, unpaidAmount] = await Promise.all([
      sb.from('fines').select('id', { count: 'exact', head: true }).eq('status', 'unpaid'),
      sb.from('fines').select('id', { count: 'exact', head: true }).eq('status', 'paid'),
      sb.from('fines').select('amount').eq('status', 'unpaid'),
    ])

    const totalUnpaid = (unpaidAmount.data ?? []).reduce((s, f) => s + (f.amount ?? 0), 0)

    return {
      unpaidCount: unpaidCount.count ?? 0,
      paidCount:   paidCount.count   ?? 0,
      totalUnpaid,
      error: null,
    }
  } catch (err) {
    console.error('[getFineStats]', err.message)
    return { unpaidCount: 0, paidCount: 0, totalUnpaid: 0, error: err.message }
  }
}

// ── getTotalUnpaidFines ───────────────────────────────────────────────────────
/**
 * Total nominal denda belum lunas (untuk dashboard / widget).
 */
export async function getTotalUnpaidFines() {
  try {
    const { data, error } = await supabase()
      .from('fines')
      .select('amount')
      .eq('status', 'unpaid')

    if (error) throw error
    const total = (data ?? []).reduce((s, f) => s + (f.amount ?? 0), 0)
    return { total, error: null }
  } catch (err) {
    return { total: 0, error: err.message }
  }
}

// ── payFine ───────────────────────────────────────────────────────────────────
/**
 * Tandai denda sebagai lunas + cek status anggota.
 *
 * Alur:
 * 1. Validasi denda masih 'unpaid'
 * 2. Update fines: status='paid', paid_at, payment_method, payment_note
 * 3. Hitung sisa denda 'unpaid' milik anggota tersebut
 * 4. Jika 0 → update members.status = 'active' (unblock)
 *
 * @param {string} fineId
 * @param {{
 *   paidAt?:        string,  // "YYYY-MM-DD", default hari ini
 *   paymentMethod?: 'tunai'|'transfer'|'qris',
 *   paymentNote?:   string,
 * }} paymentData
 */
export async function payFine(fineId, paymentData = {}) {
  try {
    await requireStaff()
    const sb = supabase()

    // ── 1. Ambil data denda ──────────────────────────────
    const { data: fine, error: fErr } = await sb
      .from('fines')
      .select('id, member_id, status, amount')
      .eq('id', fineId)
      .single()

    if (fErr) throw fErr
    if (!fine) throw new Error('Denda tidak ditemukan.')
    if (fine.status === 'paid') {
      return { success: false, error: 'Denda ini sudah dilunasi sebelumnya.' }
    }

    const paidAt = paymentData.paidAt ?? new Date().toISOString().split('T')[0]

    // ── 2. Update denda ──────────────────────────────────
    const { error: updateErr } = await sb
      .from('fines')
      .update({
        status:         'paid',
        paid_at:        paidAt,
        payment_method: paymentData.paymentMethod ?? 'tunai',
        payment_note:   paymentData.paymentNote?.trim() || null,
      })
      .eq('id', fineId)

    if (updateErr) throw updateErr

    // ── 3. Cek sisa denda anggota ────────────────────────
    const { count: remaining, error: countErr } = await sb
      .from('fines')
      .select('id', { count: 'exact', head: true })
      .eq('member_id', fine.member_id)
      .eq('status', 'unpaid')

    if (countErr) throw countErr

    // ── 4. Unblock anggota jika bebas denda ─────────────
    let memberUnblocked = false
    if ((remaining ?? 0) === 0) {
      const { data: member } = await sb
        .from('members')
        .select('id, status')
        .eq('id', fine.member_id)
        .single()

      if (member?.status === 'blocked') {
        const { error: memberErr } = await sb
          .from('members')
          .update({ status: 'active' })
          .eq('id', fine.member_id)

        if (memberErr) throw memberErr
        memberUnblocked = true
      }
    }

    revalidatePath('/admin/fines')
    revalidatePath(`/admin/fines/${fineId}`)
    revalidatePath('/admin/members')

    return {
      success:         true,
      memberUnblocked,
      remainingFines:  remaining ?? 0,
      error:           null,
    }
  } catch (err) {
    console.error('[payFine]', err.message)
    return { success: false, memberUnblocked: false, remainingFines: 0, error: err.message }
  }
}

// ── payAllMemberFines ─────────────────────────────────────────────────────────
/**
 * Lunasi semua denda belum lunas milik satu anggota sekaligus.
 * Useful untuk pelunasan bulk di halaman detail anggota.
 */
export async function payAllMemberFines(memberId, paymentData = {}) {
  try {
    await requireStaff()
    const sb     = supabase()
    const paidAt = paymentData.paidAt ?? new Date().toISOString().split('T')[0]

    const { data: unpaidFines, error: fetchErr } = await sb
      .from('fines')
      .select('id')
      .eq('member_id', memberId)
      .eq('status', 'unpaid')

    if (fetchErr) throw fetchErr
    if (!unpaidFines?.length) {
      return { success: false, count: 0, error: 'Tidak ada denda yang perlu dilunasi.' }
    }

    const ids = unpaidFines.map(f => f.id)

    const { error: updateErr } = await sb
      .from('fines')
      .update({
        status:         'paid',
        paid_at:        paidAt,
        payment_method: paymentData.paymentMethod ?? 'tunai',
        payment_note:   paymentData.paymentNote?.trim() || null,
      })
      .in('id', ids)

    if (updateErr) throw updateErr

    // Unblock member
    await sb
      .from('members')
      .update({ status: 'active' })
      .eq('id', memberId)
      .eq('status', 'blocked')

    revalidatePath('/admin/fines')
    revalidatePath('/admin/members')

    return { success: true, count: ids.length, error: null }
  } catch (err) {
    console.error('[payAllMemberFines]', err.message)
    return { success: false, count: 0, error: err.message }
  }
}

// ── blockMemberIfNeeded ───────────────────────────────────────────────────────
/**
 * Blokir anggota jika punya denda unpaid.
 * Dipanggil dari processReturn setelah insert denda.
 * Bisa juga dipanggil manual dari admin.
 */
export async function blockMemberIfNeeded(memberId) {
  try {
    const sb = supabase()

    const { count, error } = await sb
      .from('fines')
      .select('id', { count: 'exact', head: true })
      .eq('member_id', memberId)
      .eq('status', 'unpaid')

    if (error) throw error

    if ((count ?? 0) > 0) {
      await sb
        .from('members')
        .update({ status: 'blocked' })
        .eq('id', memberId)
        .eq('status', 'active')  // hanya block jika masih aktif
    }

    return { blocked: (count ?? 0) > 0, error: null }
  } catch (err) {
    console.error('[blockMemberIfNeeded]', err.message)
    return { blocked: false, error: err.message }
  }
}
