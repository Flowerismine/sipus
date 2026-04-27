// ============================================================
// middleware.js
// Proteksi route berdasarkan autentikasi & role untuk SIPUS
//
// Public routes (tanpa login):
//   /              → OPAC home
//   /catalog       → Katalog buku
//   /catalog/[id]  → Detail buku
//
// Role redirect setelah login:
//   admin / librarian  →  /admin
//   member             →  /member
// ============================================================

import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'

// Route yang hanya bisa diakses saat BELUM login
const AUTH_ONLY_ROUTES = ['/login', '/register']

// Route publik — boleh diakses TANPA login (OPAC)
const PUBLIC_ROUTES = ['/', '/catalog']

// Route yang hanya bisa diakses staff (admin / librarian)
const STAFF_ONLY_PREFIXES = ['/admin']

// Route yang hanya bisa diakses member
const MEMBER_ONLY_PREFIXES = ['/dashboard/member', '/member']

// Semua route yang memerlukan login
const PROTECTED_PREFIXES = [
  '/admin',
  '/dashboard',
  '/member',
  '/profile',
  '/books',
  '/loans',
  '/fines',
  '/members',
  '/returns',
  '/reservations',
  '/reports',
  '/settings',
]

// Cek apakah pathname adalah public OPAC route
function isPublicRoute(pathname) {
  return (
    pathname === '/' ||
    pathname.startsWith('/catalog')
  )
}

export async function middleware(req) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req, res })
  const { pathname } = req.nextUrl

  // ── Refresh session (wajib untuk SSR cookie sync) ─────────
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const role = session?.user?.user_metadata?.role ?? null
  const to   = (path) => NextResponse.redirect(new URL(path, req.url))

  // ── 1. Route publik OPAC: semua orang boleh akses ─────────
  if (isPublicRoute(pathname)) {
    // Jika sudah login dan akses root '/', redirect ke dashboard
    // HANYA jika kita tidak punya halaman (public)/page.jsx
    // Setelah halaman OPAC dibuat, hapus blok ini agar
    // user yang sudah login tetap bisa lihat OPAC home
    return res
  }

  // ── 2. Belum login ─────────────────────────────────────────
  if (!session) {
    if (AUTH_ONLY_ROUTES.some((r) => pathname.startsWith(r))) return res
    if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
      const loginUrl = new URL('/login', req.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    return res
  }

  // ── 3. Sudah login ─────────────────────────────────────────
  const isStaff  = role === 'admin' || role === 'librarian'
  const isMember = role === 'member'

  // Halaman auth → redirect ke dashboard sesuai role
  if (AUTH_ONLY_ROUTES.some((r) => pathname.startsWith(r))) {
    return to(isStaff ? '/admin' : '/member')
  }

  // /dashboard (tanpa suffix) → redirect sesuai role
  if (pathname === '/dashboard') {
    return to(isStaff ? '/admin' : '/member')
  }

  // /dashboard/member (legacy) → redirect ke /member
  if (pathname === '/dashboard/member' || pathname.startsWith('/dashboard/member/')) {
    return to(pathname.replace('/dashboard/member', '/member'))
  }

  // Staff-only routes → member tidak boleh masuk
  if (STAFF_ONLY_PREFIXES.some((p) => pathname.startsWith(p)) && isMember) {
    return to('/member')
  }

  // Member-only routes → staff di-redirect ke admin
  if (MEMBER_ONLY_PREFIXES.some((p) => pathname.startsWith(p)) && isStaff) {
    return to('/admin')
  }

  // Staff mengakses legacy URLs → redirect ke /admin equivalents
  if (isStaff) {
    const staffRedirects = {
      '/books':        '/admin/books',
      '/loans':        '/admin/loans',
      '/fines':        '/admin/fines',
      '/members':      '/admin/members',
      '/returns':      '/admin/returns',
      '/reservations': '/admin/reservations',
      '/reports':      '/admin/reports',
      '/settings':     '/admin/settings',
    }
    for (const [from, dest] of Object.entries(staffRedirects)) {
      if (pathname === from || pathname.startsWith(from + '/')) {
        return to(dest + pathname.slice(from.length))
      }
    }
  }

  // Member mengakses /reservations (legacy URL)
  if (isMember && (pathname === '/reservations' || pathname.startsWith('/reservations/'))) {
    return to('/member/reservations')
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
