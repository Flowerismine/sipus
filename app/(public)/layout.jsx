'use client'

// ============================================================
// app/(public)/layout.jsx
// Layout publik: Navbar + Footer untuk halaman OPAC
// Bisa diakses tanpa login
// ============================================================

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  BookOpen,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Library,
  ChevronRight,
} from 'lucide-react'

export default function PublicLayout({ children }) {
  const [user, setUser]               = useState(null)
  const [role, setRole]               = useState(null)
  const [mobileOpen, setMobileOpen]   = useState(false)
  const pathname = usePathname()

  // ── Auth state ──────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setRole(session?.user?.user_metadata?.role ?? null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      setRole(session?.user?.user_metadata?.role ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const isStaff      = role === 'admin' || role === 'librarian'
  const dashboardHref = isStaff ? '/admin' : '/dashboard/member'

  const navLinks = [
    { href: '/',        label: 'Beranda'  },
    { href: '/catalog', label: 'Katalog'  },
  ]

  const isActive = (href) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">

      {/* ── Navbar ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm group-hover:bg-primary-700 transition-colors">
                <Library size={18} className="text-white" />
              </div>
              <div className="leading-none">
                <p className="font-display font-bold text-gray-900 text-lg tracking-tight">SIPUS</p>
                <p className="text-[10px] text-gray-400 font-medium hidden sm:block">Perpustakaan Digital</p>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive(href)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {label}
                </Link>
              ))}
            </nav>

            {/* Desktop Auth Buttons */}
            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <>
                  <Link
                    href={dashboardHref}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <LayoutDashboard size={15} />
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
                  >
                    <LogOut size={15} />
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors shadow-sm"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>

            {/* Mobile toggle */}
            <button
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white px-4 pt-3 pb-4 space-y-1 animate-slide-in">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive(href)
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {label}
                <ChevronRight size={14} className="opacity-40" />
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-gray-100 space-y-1">
              {user ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
                  >
                    <LayoutDashboard size={15} /> Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <LogOut size={15} /> Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg text-center"
                  >
                    Daftar Sekarang
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ── Main Content ───────────────────────────────────── */}
      <main className="flex-1">{children}</main>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Library size={16} className="text-white" />
                </div>
                <span className="font-display font-bold text-gray-900">SIPUS</span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                Sistem Informasi Perpustakaan modern yang memudahkan akses koleksi dan peminjaman buku.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-semibold text-gray-900 text-sm mb-3">Navigasi</h4>
              <ul className="space-y-2">
                {[
                  { href: '/', label: 'Beranda' },
                  { href: '/catalog', label: 'Katalog Buku' },
                  { href: '/login', label: 'Masuk' },
                  { href: '/register', label: 'Daftar Anggota' },
                ].map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Info */}
            <div>
              <h4 className="font-semibold text-gray-900 text-sm mb-3">Informasi</h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li>📚 Koleksi buku beragam & terkini</li>
                <li>🔍 Pencarian mudah & cepat</li>
                <li>📱 Bisa diakses dari mana saja</li>
                <li>⏰ Jam layanan: 08.00 – 16.00</li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-100 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} SIPUS — Sistem Informasi Perpustakaan. Semua hak dilindungi.
            </p>
            <p className="text-xs text-gray-400">Dibangun dengan ❤️ untuk kemudahan belajar</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
