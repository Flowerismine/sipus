'use server'

// lib/actions/reservations.js
// Server Actions modul Reservasi Buku (Antrian)
// Akses: admin/librarian (requireStaff) untuk mutasi staff
//        member + staff untuk baca & cancel milik sendiri

import { revalidatePath }             from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff, requireAuth }  from '@/lib/auth'

function supabase() {
  return createSupabaseServerClient()
}

// ── Selector ──────────────────────────────────────────────────────────────────

const RESERVATION_SELECT = `
  id, book_id, member_id, reserved_at, expires_at,
  status, queue_number, notes, created_at,
  members(id, name, nim, email, phone),
  books(id, title, author, cover_url, stock)
`

// ── getReservations ───────────────────────────────────────────────────────────
/**
 * Daftar reservasi untuk admin dengan filter status, search, dan pagination.
 *
 * @param {{
 *   status?:   'all'|'pending'|'ready'|'fulfilled'|'cancelled'|'expired'|'done',
 *   search?:   string,
 *   page?:     number,
 *   pageSize?: number,
 * }} params
 */
export async function getReservations({
  status   = 'pending',
  search   = '',
  page     = 1,
  pageSize = 15,
} = {}) {
  try {
    const sb   = supabase()
    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    let query = sb
      .from('reservations')
      .select(RESERVATION_SELECT, { count: 'exact' })

    if (status && status !== 'all') {
      // Tab "Selesai & Dibatalkan" menampilkan keduanya
      if (status === 'done') {
        query = query.in('status', ['fulfilled', 'cancelled', 'expired'])
      } else {
        query = query.eq('status', status)
      }
    }

    const { data, error, count } = await query
      .order('queue_number', { ascending: true })
      .order('created_at',   { ascending: false })
      .range(from, to)

    if (error) throw error

    let filtered = data ?? []
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      filtered = filtered.filter(r =>
        r.members?.name?.toLowerCase().includes(q) ||
        r.members?.nim?.toLowerCase().includes(q)  ||
        r.books?.title?.toLowerCase().includes(q)
      )
    }

    return {
      data:       filtered,
      count:      count      ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getReservations]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getMemberReservations ─────────────────────────────────────────────────────
/**
 * Semua reservasi milik satu member (untuk halaman member/reservations).
 */
export async function getMemberReservations(memberId) {
  try {
    const { data, error } = await supabase()
      .from('reservations')
      .select(RESERVATION_SELECT)
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    console.error('[getMemberReservations]', err.message)
    return { data: [], error: err.message }
  }
}

// ── getReservationStats ───────────────────────────────────────────────────────
/**
 * Statistik ringkasan semua status reservasi.
 */
export async function getReservationStats() {
  try {
    const sb = supabase()
    const [waiting, ready, fulfilled, done] = await Promise.all([
      sb.from('reservations').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      sb.from('reservations').select('id', { count: 'exact', head: true }).eq('status', 'ready'),
      sb.from('reservations').select('id', { count: 'exact', head: true }).eq('status', 'fulfilled'),
      sb.from('reservations').select('id', { count: 'exact', head: true }).in('status', ['cancelled', 'expired']),
    ])
    return {
      waiting:   waiting.count   ?? 0,
      ready:     ready.count     ?? 0,
      fulfilled: fulfilled.count ?? 0,
      done:      done.count      ?? 0,
      error: null,
    }
  } catch (err) {
    console.error('[getReservationStats]', err.message)
    return { waiting: 0, ready: 0, fulfilled: 0, done: 0, error: err.message }
  }
}

// ── createReservation ─────────────────────────────────────────────────────────
/**
 * Buat reservasi baru untuk buku yang stok = 0.
 * Queue number di-set otomatis oleh trigger DB (auto_queue_number).
 *
 * @param {string} bookId
 * @param {string} memberId
 */
export async function createReservation(bookId, memberId) {
  try {
    const sb = supabase()

    // 1. Validasi buku ada dan stok habis
    const { data: book, error: bookErr } = await sb
      .from('books')
      .select('id, title, stock')
      .eq('id', bookId)
      .single()

    if (bookErr) throw bookErr
    if (!book) throw new Error('Buku tidak ditemukan.')

    if ((book.stock ?? 0) > 0) {
      return {
        success: false,
        error: 'Buku masih tersedia di rak. Silakan pinjam langsung ke pustakawan.',
      }
    }

    // 2. Cek duplikat reservasi aktif
    const { data: existing } = await sb
      .from('reservations')
      .select('id, status, queue_number')
      .eq('book_id', bookId)
      .eq('member_id', memberId)
      .in('status', ['pending', 'ready'])
      .maybeSingle()

    if (existing) {
      return {
        success: false,
        error: `Kamu sudah ada di antrian (no. ${existing.queue_number}) untuk buku ini.`,
      }
    }

    // 3. Hitung posisi antrian saat ini (informasi saja, queue_number di-set trigger)
    const { count: queueCount } = await sb
      .from('reservations')
      .select('id', { count: 'exact', head: true })
      .eq('book_id', bookId)
      .in('status', ['pending', 'ready'])

    // 4. Insert reservasi — queue_number di-set oleh trigger auto_queue_number
    const { data: reservation, error: insertErr } = await sb
      .from('reservations')
      .insert({
        book_id:    bookId,
        member_id:  memberId,
        status:     'pending',
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 hari default
      })
      .select(RESERVATION_SELECT)
      .single()

    if (insertErr) throw insertErr

    revalidatePath('/admin/reservations')
    revalidatePath('/member/reservations')

    return {
      success:     true,
      reservation,
      queuePosition: (queueCount ?? 0) + 1,
      error:       null,
    }
  } catch (err) {
    console.error('[createReservation]', err.message)
    return { success: false, reservation: null, error: err.message }
  }
}

// ── cancelReservation ─────────────────────────────────────────────────────────
/**
 * Batalkan reservasi (oleh member pemilik atau staff).
 * Hanya bisa untuk status 'pending' atau 'ready'.
 *
 * @param {string} id - Reservation ID
 */
export async function cancelReservation(id) {
  try {
    const sb = supabase()

    const { data: reservation, error: fetchErr } = await sb
      .from('reservations')
      .select('id, status, book_id, member_id, queue_number')
      .eq('id', id)
      .single()

    if (fetchErr) throw fetchErr
    if (!reservation) throw new Error('Reservasi tidak ditemukan.')

    if (!['pending', 'ready'].includes(reservation.status)) {
      return {
        success: false,
        error:   'Hanya reservasi berstatus Menunggu atau Siap Diambil yang dapat dibatalkan.',
      }
    }

    const { error: updateErr } = await sb
      .from('reservations')
      .update({ status: 'cancelled' })
      .eq('id', id)

    if (updateErr) throw updateErr

    // Jika yang dibatalkan berstatus 'ready', aktifkan next di antrian
    if (reservation.status === 'ready') {
      await checkAndActivateNextReservation(reservation.book_id)
    }

    revalidatePath('/admin/reservations')
    revalidatePath('/member/reservations')

    return { success: true, error: null }
  } catch (err) {
    console.error('[cancelReservation]', err.message)
    return { success: false, error: err.message }
  }
}

// ── fulfillReservation ────────────────────────────────────────────────────────
/**
 * Tandai reservasi sebagai terpenuhi (buku sudah diambil/dipinjam).
 * Hanya bisa untuk status 'ready'. Akses: staff saja.
 *
 * @param {string} id - Reservation ID
 */
export async function fulfillReservation(id) {
  try {
    await requireStaff()
    const sb = supabase()

    const { data: reservation, error: fetchErr } = await sb
      .from('reservations')
      .select('id, status, book_id, member_id')
      .eq('id', id)
      .single()

    if (fetchErr) throw fetchErr
    if (!reservation) throw new Error('Reservasi tidak ditemukan.')

    if (reservation.status !== 'ready') {
      return {
        success: false,
        error:   'Hanya reservasi berstatus "Siap Diambil" yang dapat ditandai terpenuhi.',
      }
    }

    const { error: updateErr } = await sb
      .from('reservations')
      .update({ status: 'fulfilled' })
      .eq('id', id)

    if (updateErr) throw updateErr

    revalidatePath('/admin/reservations')
    revalidatePath('/member/reservations')

    return { success: true, error: null }
  } catch (err) {
    console.error('[fulfillReservation]', err.message)
    return { success: false, error: err.message }
  }
}

// ── checkAndActivateNextReservation ──────────────────────────────────────────
/**
 * Cek dan aktifkan reservasi berikutnya dalam antrian setelah buku tersedia.
 * Dipanggil dari processReturn (returns.js) dan cancelReservation.
 *
 * Alur:
 * 1. Expire semua reservasi 'ready' yang sudah melewati expires_at
 * 2. Cari reservasi 'pending' pertama (urut queue_number asc)
 * 3. Update status → 'ready', expires_at = sekarang + 2 hari
 * 4. Simpan notifikasi (silent fail jika tabel belum ada)
 *
 * @param {string} bookId
 * @returns {{ activated: boolean, reservation: object|null, error: string|null }}
 */
export async function checkAndActivateNextReservation(bookId) {
  try {
    const sb  = supabase()
    const now = new Date().toISOString()

    // ── 1. Expire semua 'ready' yang sudah kadaluarsa ────────────
    const { data: expiredReady } = await sb
      .from('reservations')
      .select('id, member_id')
      .eq('book_id', bookId)
      .eq('status', 'ready')
      .lt('expires_at', now)

    if (expiredReady?.length) {
      await sb
        .from('reservations')
        .update({ status: 'expired' })
        .in('id', expiredReady.map(r => r.id))
    }

    // Cek apakah masih ada 'ready' aktif (belum expired)
    const { count: activeReady } = await sb
      .from('reservations')
      .select('id', { count: 'exact', head: true })
      .eq('book_id', bookId)
      .eq('status', 'ready')

    // Jika masih ada yang ready aktif, jangan aktifkan yang baru
    if ((activeReady ?? 0) > 0) {
      return { activated: false, reservation: null, error: null }
    }

    // ── 2. Cari reservasi 'pending' berikutnya ───────────────────
    const { data: next, error: nextErr } = await sb
      .from('reservations')
      .select('id, member_id, book_id')
      .eq('book_id', bookId)
      .eq('status', 'pending')
      .order('queue_number', { ascending: true })
      .order('created_at',   { ascending: true })
      .limit(1)
      .maybeSingle()

    if (nextErr) throw nextErr
    if (!next) return { activated: false, reservation: null, error: null }

    // ── 3. Aktifkan → 'ready', expires_at = +2 hari ─────────────
    const expiresAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()

    const { data: updated, error: updateErr } = await sb
      .from('reservations')
      .update({ status: 'ready', expires_at: expiresAt })
      .eq('id', next.id)
      .select(`id, member_id, book_id, expires_at, books(title)`)
      .single()

    if (updateErr) throw updateErr

    // ── 4. Simpan notifikasi (silent fail) ───────────────────────
    try {
      const expiresLabel = new Date(expiresAt).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
      await sb.from('notifications').insert({
        member_id:    next.member_id,
        type:         'reservation_ready',
        title:        'Buku Siap Diambil!',
        message:      `"${updated.books?.title ?? 'Buku'}" sudah bisa diambil. Ambil sebelum ${expiresLabel}.`,
        reference_id: next.id,
        is_read:      false,
      })
    } catch (_) {
      // Tabel notifications mungkin belum dibuat — tidak masalah
    }

    return { activated: true, reservation: updated, error: null }
  } catch (err) {
    console.error('[checkAndActivateNextReservation]', err.message)
    return { activated: false, reservation: null, error: err.message }
  }
}

// ── checkExpiredReservations ──────────────────────────────────────────────────
/**
 * Scan semua reservasi 'ready' yang sudah kadaluarsa, expire, lalu aktifkan
 * antrian berikutnya per buku. Jalankan via cron atau tombol manual admin.
 */
export async function checkExpiredReservations() {
  try {
    await requireStaff()
    const sb  = supabase()
    const now = new Date().toISOString()

    const { data: expired, error: fetchErr } = await sb
      .from('reservations')
      .select('id, book_id')
      .eq('status', 'ready')
      .lt('expires_at', now)

    if (fetchErr) throw fetchErr
    if (!expired?.length) return { count: 0, bookIds: [], error: null }

    // Expire semua
    await sb
      .from('reservations')
      .update({ status: 'expired' })
      .in('id', expired.map(r => r.id))

    // Aktifkan antrian berikutnya per buku
    const uniqueBookIds = [...new Set(expired.map(r => r.book_id))]
    for (const bookId of uniqueBookIds) {
      await checkAndActivateNextReservation(bookId)
    }

    revalidatePath('/admin/reservations')

    return { count: expired.length, bookIds: uniqueBookIds, error: null }
  } catch (err) {
    console.error('[checkExpiredReservations]', err.message)
    return { count: 0, bookIds: [], error: err.message }
  }
}
