'use server'

// ============================================================
// lib/actions/settings.js
// Server Actions untuk Pengaturan Sistem SIPUS
// Akses: requireAdmin() — hanya admin
// ============================================================

import { revalidatePath }              from 'next/cache'
import { createSupabaseServerClient }  from '@/lib/supabase-server'
import { createClient }                from '@supabase/supabase-js'
import { requireAdmin, requireStaff }  from '@/lib/auth'

// ── Helper internal ───────────────────────────────────────────

function supabase() {
  return createSupabaseServerClient()
}

function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

// ─────────────────────────────────────────────────────────────
// APP SETTINGS — CRUD
// ─────────────────────────────────────────────────────────────

/**
 * Ambil satu nilai setting berdasarkan key.
 * Aman untuk dipanggil dari Server Components (tanpa auth check).
 *
 * @param {string} key
 * @returns {Promise<string|null>}
 */
export async function getSetting(key) {
  try {
    const sb = supabase()
    const { data, error } = await sb
      .from('app_settings')
      .select('setting_value')
      .eq('setting_key', key)
      .single()

    if (error) return null
    return data?.setting_value ?? null
  } catch {
    return null
  }
}

/**
 * Ambil semua settings sekaligus.
 * Return object { key: value, ... }
 *
 * @returns {Promise<Record<string,string>>}
 */
export async function getAllSettings() {
  try {
    const sb = supabase()
    const { data, error } = await sb
      .from('app_settings')
      .select('setting_key, setting_value')
      .order('setting_key')

    if (error || !data) return {}

    return Object.fromEntries(data.map(r => [r.setting_key, r.setting_value]))
  } catch {
    return {}
  }
}

/**
 * Update satu setting.
 * Memerlukan role admin.
 *
 * @param {string} key
 * @param {string} value
 */
export async function updateSetting(key, value) {
  await requireAdmin()
  try {
    const sb = supabase()
    const { error } = await sb
      .from('app_settings')
      .upsert(
        { setting_key: key, setting_value: String(value) },
        { onConflict: 'setting_key' }
      )

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/settings')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Update banyak settings sekaligus (batch upsert).
 * @param {Record<string,string>} settings — { key: value }
 */
export async function updateSettings(settings) {
  await requireAdmin()
  try {
    const sb = supabase()
    const rows = Object.entries(settings).map(([k, v]) => ({
      setting_key:   k,
      setting_value: String(v ?? ''),
    }))

    const { error } = await sb
      .from('app_settings')
      .upsert(rows, { onConflict: 'setting_key' })

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/settings')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// ─────────────────────────────────────────────────────────────
// BOOK CATEGORIES — CRUD
// ─────────────────────────────────────────────────────────────

/**
 * Ambil semua kategori buku, diurutkan alfabetis.
 */
export async function getCategories() {
  try {
    const sb = supabase()
    const { data, error } = await sb
      .from('book_categories')
      .select('id, name, description, created_at')
      .order('name')

    if (error) return { data: [], error: error.message }
    return { data: data ?? [], error: null }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Tambah kategori baru.
 * @param {{ name: string, description?: string }} payload
 */
export async function createCategory({ name, description = '' }) {
  await requireStaff()
  try {
    if (!name?.trim()) return { success: false, error: 'Nama kategori wajib diisi' }

    const sb = supabase()
    const { error } = await sb
      .from('book_categories')
      .insert({ name: name.trim(), description: description.trim() || null })

    if (error) {
      if (error.code === '23505') return { success: false, error: 'Nama kategori sudah ada' }
      return { success: false, error: error.message }
    }

    revalidatePath('/admin/settings')
    revalidatePath('/admin/books')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Update nama/deskripsi kategori.
 * @param {string} id
 * @param {{ name?: string, description?: string }} payload
 */
export async function updateCategory(id, { name, description }) {
  await requireStaff()
  try {
    if (!id) return { success: false, error: 'ID kategori wajib' }

    const updates = {}
    if (name !== undefined)        updates.name        = name.trim()
    if (description !== undefined) updates.description = description.trim() || null

    const sb = supabase()
    const { error } = await sb
      .from('book_categories')
      .update(updates)
      .eq('id', id)

    if (error) {
      if (error.code === '23505') return { success: false, error: 'Nama kategori sudah ada' }
      return { success: false, error: error.message }
    }

    revalidatePath('/admin/settings')
    revalidatePath('/admin/books')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Hapus kategori. Buku dengan kategori ini akan di-set NULL.
 * @param {string} id
 */
export async function deleteCategory(id) {
  await requireStaff()
  try {
    const sb = supabase()

    // Cek apakah kategori masih dipakai buku
    const { count } = await sb
      .from('books')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id)

    if (count > 0) {
      return {
        success: false,
        error: `Kategori masih digunakan oleh ${count} buku. Ubah kategori buku terlebih dahulu.`,
      }
    }

    const { error } = await sb.from('book_categories').delete().eq('id', id)
    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/settings')
    revalidatePath('/admin/books')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// ─────────────────────────────────────────────────────────────
// MANAJEMEN USER SISTEM (admin & librarian)
// ─────────────────────────────────────────────────────────────

/**
 * Ambil semua user sistem (admin & librarian) dari auth.users.
 * Memerlukan service role key.
 */
export async function getSystemUsers() {
  await requireAdmin()
  try {
    const admin = supabaseAdmin()
    const { data, error } = await admin.auth.admin.listUsers()

    if (error) return { data: [], error: error.message }

    const systemUsers = (data.users ?? [])
      .filter(u => ['admin', 'librarian'].includes(u.user_metadata?.role))
      .map(u => ({
        id:             u.id,
        email:          u.email,
        name:           u.user_metadata?.name ?? '',
        role:           u.user_metadata?.role ?? '',
        created_at:     u.created_at,
        last_sign_in_at:u.last_sign_in_at,
        email_confirmed: !!u.email_confirmed_at,
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

    return { data: systemUsers, error: null }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Tambah librarian baru (buat akun Supabase Auth).
 * @param {{ name: string, email: string, password: string }} payload
 */
export async function createLibrarian({ name, email, password }) {
  await requireAdmin()
  try {
    if (!name?.trim())  return { success: false, error: 'Nama wajib diisi' }
    if (!email?.trim()) return { success: false, error: 'Email wajib diisi' }
    if (!password || password.length < 6)
      return { success: false, error: 'Password minimal 6 karakter' }

    const admin = supabaseAdmin()
    const { data, error } = await admin.auth.admin.createUser({
      email:          email.trim(),
      password,
      email_confirm:  true,
      user_metadata:  { name: name.trim(), role: 'librarian' },
    })

    if (error) {
      if (error.message?.includes('already registered'))
        return { success: false, error: 'Email sudah terdaftar' }
      return { success: false, error: error.message }
    }

    revalidatePath('/admin/settings')
    return { success: true, data: data.user }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Hapus user sistem (hanya librarian yang bisa dihapus oleh admin).
 * @param {string} userId
 */
export async function deleteSystemUser(userId) {
  await requireAdmin()
  try {
    // Cegah admin menghapus dirinya sendiri — cek di client, tapi double-check di server
    const admin = supabaseAdmin()
    const { data: user, error: fetchError } = await admin.auth.admin.getUserById(userId)

    if (fetchError) return { success: false, error: fetchError.message }
    if (user?.user?.user_metadata?.role === 'admin')
      return { success: false, error: 'Akun admin tidak bisa dihapus melalui fitur ini' }

    const { error } = await admin.auth.admin.deleteUser(userId)
    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/settings')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Reset password user sistem.
 * Kirim email reset password via Supabase Auth.
 * @param {string} email
 */
export async function resetUserPassword(email) {
  await requireAdmin()
  try {
    const sb = supabase()
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/login`,
    })

    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Update nama user sistem.
 * @param {string} userId
 * @param {string} name
 */
export async function updateUserName(userId, name) {
  await requireAdmin()
  try {
    const admin = supabaseAdmin()
    const { error } = await admin.auth.admin.updateUserById(userId, {
      user_metadata: { name: name.trim() },
    })

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/settings')
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// ─────────────────────────────────────────────────────────────
// RUNTIME SETTINGS LOADER
// Untuk menggantikan konstanta hardcoded di lib/constants.js
// ─────────────────────────────────────────────────────────────

/**
 * Ambil FINE_SETTINGS dari database (untuk override konstanta di runtime).
 * Fallback ke nilai default jika database tidak tersedia.
 */
export async function getRuntimeSettings() {
  try {
    const all = await getAllSettings()
    return {
      finePerDay:           Number(all.fine_per_day)             || 1000,
      maxLoanDays:          Number(all.loan_duration_days)        || 7,
      maxActiveLoans:       Number(all.max_books_per_member)      || 3,
      reservationExpireDays:Number(all.reservation_expire_days)   || 3,
      maxFineAmount:        Number(all.max_fine_amount)           || 50000,
      libraryName:          all.library_name                      || 'Perpustakaan SIPUS',
      libraryAddress:       all.library_address                   || '',
      libraryPhone:         all.library_phone                     || '',
      libraryEmail:         all.library_email                     || '',
      libraryLogoUrl:       all.library_logo_url                  || '',
    }
  } catch {
    return {
      finePerDay:           1000,
      maxLoanDays:          7,
      maxActiveLoans:       3,
      reservationExpireDays:3,
      maxFineAmount:        50000,
      libraryName:          'Perpustakaan SIPUS',
      libraryAddress:       '',
      libraryPhone:         '',
      libraryEmail:         '',
      libraryLogoUrl:       '',
    }
  }
}
