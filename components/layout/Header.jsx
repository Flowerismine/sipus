'use client'

// components/layout/Header.jsx
// Header dashboard SIPUS — search, notifikasi, user dropdown + role badge

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import {
  Menu, Search, Bell, ChevronDown,
  User, Settings, Crown, BookOpen,
  LogOut, X, Check,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getInitials } from '@/lib/utils'
import LogoutButton from '@/components/auth/LogoutButton'

// ── Config tiap role ──────────────────────────────────────────────────────────

const ROLE_CONFIG = {
  admin:     { label: 'Administrator', icon: Crown,    badge: 'bg-violet-100 text-violet-700 ring-violet-200',  avatar: 'bg-violet-600' },
  librarian: { label: 'Pustakawan',    icon: BookOpen, badge: 'bg-blue-100   text-blue-700   ring-blue-200',    avatar: 'bg-blue-600'   },
  member:    { label: 'Anggota',       icon: User,     badge: 'bg-emerald-100 text-emerald-700 ring-emerald-200', avatar: 'bg-emerald-600' },
}

// Mock notifikasi — ganti dengan data real dari Supabase
const MOCK_NOTIFICATIONS = [
  { id: 1, type: 'overdue', msg: '3 peminjaman jatuh tempo hari ini',    time: '5 menit lalu',  read: false },
  { id: 2, type: 'return',  msg: 'Buku "Laskar Pelangi" telah dikembalikan', time: '1 jam lalu', read: false },
  { id: 3, type: 'fine',    msg: 'Denda baru: Rp 5.000 dari Budi Santoso', time: '3 jam lalu',  read: true  },
]

// ── Komponen Notifikasi Bell ──────────────────────────────────────────────────

function NotificationBell() {
  const [open, setOpen]       = useState(false)
  const [notifs, setNotifs]   = useState(MOCK_NOTIFICATIONS)
  const unread = notifs.filter(n => !n.read).length
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const markAllRead = () => setNotifs(prev => prev.map(n => ({ ...n, read: true })))

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
        aria-label="Notifikasi"
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-80 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-200/60 overflow-hidden">
          {/* Header dropdown */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">Notifikasi</h3>
            {unread > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
                <Check size={11} /> Tandai semua dibaca
              </button>
            )}
          </div>

          {/* List notifikasi */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
            {notifs.map(n => (
              <div key={n.id} className={cn('flex gap-3 px-4 py-3 hover:bg-slate-50 transition-colors', !n.read && 'bg-blue-50/40')}>
                <div className={cn('mt-0.5 h-2 w-2 flex-shrink-0 rounded-full', !n.read ? 'bg-blue-500' : 'bg-transparent')} />
                <div className="min-w-0">
                  <p className="text-xs text-slate-700 leading-relaxed">{n.msg}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{n.time}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100">
            <Link href="/notifications" className="text-xs text-blue-600 hover:text-blue-700 font-medium">
              Lihat semua notifikasi →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Komponen utama Header ─────────────────────────────────────────────────────

export default function Header({ user, role, onOpenMobileSidebar }) {
  const router     = useRouter()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchVal, setSearchVal]       = useState('')
  const dropdownRef = useRef(null)

  const displayName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Pengguna'
  const config      = ROLE_CONFIG[role] ?? ROLE_CONFIG.member
  const RoleIcon    = config.icon

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchVal.trim()) {
      router.push(`/books?q=${encodeURIComponent(searchVal.trim())}`)
      setSearchVal('')
    }
  }

  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 gap-3">

      {/* ── Kiri: hamburger (mobile) + search ─────────────── */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile menu button */}
        <button
          onClick={onOpenMobileSidebar}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors lg:hidden"
          aria-label="Buka menu"
        >
          <Menu size={18} />
        </button>

        {/* Search */}
        <div className="relative flex-1 max-w-xs sm:max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="Cari buku, anggota... (Enter)"
            className="
              w-full rounded-xl border border-slate-200 bg-slate-50
              py-2 pl-8.5 pr-3 text-sm text-slate-700 placeholder-slate-400
              focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-300
              transition-all duration-150
            "
          />
          {searchVal && (
            <button
              onClick={() => setSearchVal('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Kanan: notifikasi + user menu ─────────────────── */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <NotificationBell />

        {/* Divider */}
        <div className="mx-1 h-6 w-px bg-slate-200" />

        {/* User dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setDropdownOpen(v => !v)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100 transition-colors"
          >
            {/* Avatar */}
            <div className={cn(
              'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm',
              config.avatar,
            )}>
              {getInitials(displayName)}
            </div>

            {/* Name + role (hidden on mobile) */}
            <div className="hidden sm:block text-left min-w-0">
              <p className="text-[13px] font-semibold text-slate-800 leading-tight truncate max-w-[120px]">
                {displayName}
              </p>
              <div className={cn(
                'inline-flex items-center gap-1 rounded-full px-1.5 py-0 text-[9px] font-semibold uppercase tracking-wide ring-1',
                config.badge,
              )}>
                <RoleIcon size={8} />
                {config.label}
              </div>
            </div>

            <ChevronDown size={13} className={cn('text-slate-400 transition-transform duration-200', dropdownOpen && 'rotate-180')} />
          </button>

          {/* Dropdown panel */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-200/60 overflow-hidden">

              {/* Info user */}
              <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow',
                    config.avatar,
                  )}>
                    {getInitials(displayName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{displayName}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                  </div>
                </div>
                <div className={cn(
                  'mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ring-1',
                  config.badge,
                )}>
                  <RoleIcon size={9} />
                  {config.label}
                </div>
              </div>

              {/* Menu items */}
              <div className="py-1.5">
                {[
                  { href: (role === 'admin' || role === 'librarian') ? '/admin/settings' : '/member/profile', icon: User,     label: 'Profil Saya' },
                  { href: (role === 'admin' || role === 'librarian') ? '/admin/settings' : '/settings', icon: Settings, label: 'Pengaturan'  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <item.icon size={15} className="text-slate-400" />
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="border-t border-slate-100 px-2 pb-2 pt-1">
                <LogoutButton
                  variant="ghost"
                  label="Keluar dari Akun"
                  icon={<LogOut size={15} className="text-red-400" />}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                  onLogout={() => setDropdownOpen(false)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
