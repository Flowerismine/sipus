'use server'

// lib/actions/members.js
// Server Actions CRUD Anggota — termasuk pembuatan akun Supabase Auth
// Akses: admin & librarian (requireStaff)

import { revalidatePath }             from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff }               from '@/lib/auth'
import { createClient }               from '@supabase/supabase-js'

// ── Helper internal ───────────────────────────────────────────────────────────

function supabase() {
  return createSupabaseServerClient()
}

/**
 * Client dengan service-role key — digunakan HANYA untuk membuat/mengelola
 * akun auth. Jangan expose ke client.
 */
function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

function sanitize(data) {
  const clean = { ...data }
  for (const key of Object.keys(clean)) {
    if (clean[key] === '' || clean[key] === null || clean[key] === undefined) {
      clean[key] = null
    }
  }
  return clean
}

// ── getMembers ────────────────────────────────────────────────────────────────
/**
 * Daftar anggota dengan search, filter status, dan pagination.
 *
 * @param {{
 *   search?:   string,
 *   status?:   'all'|'active'|'inactive'|'blocked',
 *   page?:     number,
 *   pageSize?: number,
 *   orderBy?:  string,
 *   ascending?: boolean,
 * }} params
 * @returns {{ data: object[], count: number, totalPages: number, error: string|null }}
 */
export async function getMembers({
  search    = '',
  status    = 'all',
  page      = 1,
  pageSize  = 10,
  orderBy   = 'created_at',
  ascending = false,
} = {}) {
  try {
    const sb = supabase()

    // Sub-query jumlah pinjam per anggota (semua status)
    let query = sb
      .from('members')
      .select(
        `id, name, nim, email, phone, status, member_since, created_at,
         loans(count)`,
        { count: 'exact' }
      )

    if (search.trim()) {
      query = query.or(
        `name.ilike.%${search.trim()}%,nim.ilike.%${search.trim()}%,email.ilike.%${search.trim()}%`
      )
    }

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    const { data, error, count } = await query
      .order(orderBy, { ascending })
      .range(from, to)

    if (error) throw error

    return {
      data:       data       ?? [],
      count:      count      ?? 0,
      totalPages: Math.ceil((count ?? 0) / pageSize),
      error:      null,
    }
  } catch (err) {
    console.error('[getMembers]', err.message)
    return { data: [], count: 0, totalPages: 0, error: err.message }
  }
}

// ── getMemberById ─────────────────────────────────────────────────────────────
/**
 * Detail anggota + statistik + riwayat pinjam + denda aktif.
 *
 * @param {string} id
 * @returns {{
 *   member:    object|null,
 *   stats:     { totalLoans: number, activeLoans: number, unpaidFines: number },
 *   loans:     object[],
 *   fines:     object[],
 *   error:     string|null,
 * }}
 */
export async function getMemberById(id) {
  try {
    const sb = supabase()

    const [memberRes, loansRes, finesRes] = await Promise.all([
      sb.from('members').select('*').eq('id', id).single(),

      sb.from('loans')
        .select('id, status, loan_date, due_date, return_date, books(title, author, cover_url)')
        .eq('member_id', id)
        .order('loan_date', { ascending: false })
        .limit(20),

      // Tabel fines: id, member_id, loan_id, amount, reason, status (paid/unpaid)
      // Jika tabel belum ada, query akan mengembalikan [] dan tidak throw
      sb.from('fines')
        .select('id, amount, reason, status, created_at, loans(books(title))')
        .eq('member_id', id)
        .eq('status', 'unpaid')
        .order('created_at', { ascending: false }),
    ])

    if (memberRes.error) throw memberRes.error

    const loans     = loansRes.data ?? []
    const fines     = finesRes.data ?? []
    const totalLoans  = loans.length
    const activeLoans = loans.filter(l => ['active', 'overdue'].includes(l.status)).length
    const unpaidFines = fines.reduce((sum, f) => sum + (Number(f.amount) || 0), 0)

    return {
      member: memberRes.data ?? null,
      stats:  { totalLoans, activeLoans, unpaidFines },
      loans,
      fines,
      error:  null,
    }
  } catch (err) {
    console.error('[getMemberById]', err.message)
    return { member: null, stats: { totalLoans: 0, activeLoans: 0, unpaidFines: 0 }, loans: [], fines: [], error: err.message }
  }
}

// ── createMember ──────────────────────────────────────────────────────────────
/**
 * Tambah anggota baru + buat akun Supabase Auth.
 * Password default = NIM anggota.
 *
 * @param {object} formData  { name, nim, email, phone, address, status }
 * @returns {{ data: object|null, error: string|null }}
 */
export async function createMember(formData) {
  try {
    await requireStaff()
    const admin = supabaseAdmin()
    const sb    = supabase()

    const email    = formData.email?.trim().toLowerCase()
    const nim      = formData.nim?.trim()
    const password = nim || 'password123'   // fallback kalau NIM kosong

    // 1. Buat akun Auth terlebih dahulu
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: formData.name, nim, role: 'member' },
    })

    if (authError) throw authError

    const user_id = authData.user.id

    // 2. Insert ke tabel members
    const payload = sanitize({
      user_id,
      name:         formData.name?.trim(),
      nim:          nim,
      email,
      phone:        formData.phone?.trim(),
      address:      formData.address?.trim(),
      status:       formData.status || 'active',
      member_since: new Date().toISOString().split('T')[0],
    })

    const { data, error } = await sb
      .from('members')
      .insert([payload])
      .select()
      .single()

    if (error) {
      // Rollback: hapus akun auth yang sudah dibuat
      await admin.auth.admin.deleteUser(user_id)
      throw error
    }

    revalidatePath('/admin/members')
    return { data, error: null }
  } catch (err) {
    console.error('[createMember]', err.message)
    return { data: null, error: err.message }
  }
}

// ── updateMember ──────────────────────────────────────────────────────────────
/**
 * Update data anggota. Tidak mengubah password/auth.
 *
 * @param {string} id
 * @param {object} formData
 * @returns {{ data: object|null, error: string|null }}
 */
export async function updateMember(id, formData) {
  try {
    await requireStaff()

    const payload = sanitize({
      name:    formData.name?.trim(),
      nim:     formData.nim?.trim(),
      email:   formData.email?.trim().toLowerCase(),
      phone:   formData.phone?.trim(),
      address: formData.address?.trim(),
      status:  formData.status,
    })

    delete payload.id
    delete payload.user_id
    delete payload.created_at
    delete payload.member_since

    const { data, error } = await supabase()
      .from('members')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/members')
    revalidatePath(`/admin/members/${id}`)
    return { data, error: null }
  } catch (err) {
    console.error('[updateMember]', err.message)
    return { data: null, error: err.message }
  }
}

// ── toggleMemberStatus ────────────────────────────────────────────────────────
/**
 * Toggle status anggota: active ↔ inactive.
 * Status 'blocked' hanya bisa dibuka (ke 'active') oleh admin.
 *
 * @param {string} id
 * @param {'active'|'inactive'|'blocked'} newStatus
 * @returns {{ success: boolean, error: string|null }}
 */
export async function toggleMemberStatus(id, newStatus) {
  try {
    const { role } = await requireStaff()

    // Librarian tidak bisa blokir/buka blokir
    if (newStatus === 'blocked' && role !== 'admin') {
      return { success: false, error: 'Hanya admin yang dapat memblokir anggota.' }
    }

    const { error } = await supabase()
      .from('members')
      .update({ status: newStatus })
      .eq('id', id)

    if (error) throw error

    revalidatePath('/admin/members')
    revalidatePath(`/admin/members/${id}`)
    return { success: true, error: null }
  } catch (err) {
    console.error('[toggleMemberStatus]', err.message)
    return { success: false, error: err.message }
  }
}

// ── deleteMember ──────────────────────────────────────────────────────────────
/**
 * Hapus anggota + akun auth. Hanya admin. Gagal jika ada peminjaman aktif.
 *
 * @param {string} id
 * @returns {{ success: boolean, error: string|null }}
 */
export async function deleteMember(id) {
  try {
    const { role } = await requireStaff()
    if (role !== 'admin') {
      return { success: false, error: 'Hanya admin yang dapat menghapus anggota.' }
    }

    const sb = supabase()

    // Cek peminjaman aktif
    const { count } = await sb
      .from('loans')
      .select('id', { count: 'exact', head: true })
      .eq('member_id', id)
      .in('status', ['active', 'overdue'])

    if (count > 0) {
      return {
        success: false,
        error: `Tidak dapat menghapus — ada ${count} peminjaman aktif. Selesaikan dulu.`,
      }
    }

    // Ambil user_id untuk hapus auth
    const { data: member } = await sb
      .from('members')
      .select('user_id')
      .eq('id', id)
      .single()

    const { error } = await sb.from('members').delete().eq('id', id)
    if (error) throw error

    // Hapus akun auth jika ada
    if (member?.user_id) {
      await supabaseAdmin().auth.admin.deleteUser(member.user_id)
    }

    revalidatePath('/admin/members')
    return { success: true, error: null }
  } catch (err) {
    console.error('[deleteMember]', err.message)
    return { success: false, error: err.message }
  }
}
