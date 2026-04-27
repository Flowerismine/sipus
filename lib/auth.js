// ============================================================
// lib/auth.js
// Helper autentikasi server-side untuk SIPUS
// Digunakan di: Server Components, Server Actions, Route Handlers
// ============================================================

import { createSupabaseServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'

// ── Konstanta role ───────────────────────────────────────────
export const ROLES = {
  ADMIN:     'admin',
  LIBRARIAN: 'librarian',
  MEMBER:    'member',
}

// Dashboard redirect berdasarkan role
export const ROLE_REDIRECT = {
  admin:     '/admin',
  librarian: '/admin',
  member:    '/member',
}

// ── getSession ───────────────────────────────────────────────
/**
 * Ambil session aktif dari server.
 * @returns {Promise<import('@supabase/supabase-js').Session | null>}
 */
export async function getSession() {
  const supabase = createSupabaseServerClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()
  if (error) {
    console.error('[auth] getSession error:', error.message)
    return null
  }
  return session
}

// ── getRole ──────────────────────────────────────────────────
/**
 * Ekstrak role dari session user metadata.
 * Role disimpan di user_metadata.role saat signup.
 * @param {import('@supabase/supabase-js').Session | null} session
 * @returns {'admin' | 'librarian' | 'member' | null}
 */
export function getRole(session) {
  if (!session?.user) return null
  return session.user.user_metadata?.role ?? null
}

// ── getSessionAndRole ────────────────────────────────────────
/**
 * Helper kombinasi: ambil session + role sekaligus.
 * @returns {Promise<{ session: Session|null, role: string|null, user: User|null }>}
 */
export async function getSessionAndRole() {
  const session = await getSession()
  if (!session) return { session: null, role: null, user: null }

  const role = getRole(session)
  return { session, role, user: session.user }
}

// ── requireAuth ──────────────────────────────────────────────
/**
 * Pastikan user sudah login.
 * Redirect ke /login jika belum.
 * @returns {Promise<{ session, role, user }>}
 */
export async function requireAuth() {
  const data = await getSessionAndRole()
  if (!data.session) {
    redirect('/login')
  }
  return data
}

// ── requireRole ──────────────────────────────────────────────
/**
 * Pastikan user memiliki salah satu dari role yang diizinkan.
 * Redirect ke dashboard sesuai role jika tidak punya akses.
 *
 * @param {...string} allowedRoles - Daftar role yang diizinkan
 * @returns {Promise<{ session, role, user }>}
 *
 * @example
 * // Hanya admin:
 * await requireRole('admin')
 *
 * // Admin atau librarian:
 * await requireRole('admin', 'librarian')
 */
export async function requireRole(...allowedRoles) {
  const data = await getSessionAndRole()

  if (!data.session) {
    redirect('/login')
  }

  if (!allowedRoles.includes(data.role)) {
    const dest = ROLE_REDIRECT[data.role] ?? '/login'
    redirect(dest)
  }

  return data
}

// ── Shorthand helpers ────────────────────────────────────────

/** Hanya admin. */
export async function requireAdmin() {
  return requireRole(ROLES.ADMIN)
}

/** Admin atau librarian (staff perpustakaan). */
export async function requireStaff() {
  return requireRole(ROLES.ADMIN, ROLES.LIBRARIAN)
}

/** Hanya member. */
export async function requireMember() {
  return requireRole(ROLES.MEMBER)
}

// ── isStaff helper ───────────────────────────────────────────
/**
 * Check apakah role termasuk staff (tanpa throw/redirect).
 * Berguna untuk kondisi di dalam component.
 */
export function isStaff(role) {
  return role === ROLES.ADMIN || role === ROLES.LIBRARIAN
}

export function isAdmin(role) {
  return role === ROLES.ADMIN
}

export function isMember(role) {
  return role === ROLES.MEMBER
}
