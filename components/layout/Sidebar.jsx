'use client'

// components/layout/Sidebar.jsx
// Dark sidebar navigasi SIPUS — role-aware, collapsible, mobile-friendly

import Link        from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, BookOpen, Users, BookMarked, RotateCcw,
  CalendarCheck, Receipt, BarChart3, Settings, User,
  Library, ChevronLeft, ChevronRight, Search, History,
  X, LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import LogoutButton from '@/components/auth/LogoutButton'

// ── Navigasi per role ─────────────────────────────────────────────────────────

const ADMIN_NAV = [
  {
    group: 'Utama',
    items: [
      { label: 'Dashboard',       href: '/admin',              icon: LayoutDashboard, exact: true },
      { label: 'Koleksi Buku',    href: '/admin/books',        icon: BookOpen },
      { label: 'Anggota',         href: '/admin/members',      icon: Users },
    ],
  },
  {
    group: 'Sirkulasi',
    items: [
      { label: 'Peminjaman',      href: '/admin/loans',        icon: BookMarked },
      { label: 'Pengembalian',    href: '/admin/returns',      icon: RotateCcw },
      { label: 'Denda',           href: '/admin/fines',        icon: Receipt },
      { label: 'Reservasi',       href: '/admin/reservations', icon: CalendarCheck },
    ],
  },
  {
    group: 'Sistem',
    items: [
      { label: 'Laporan',         href: '/admin/reports',      icon: BarChart3 },
      { label: 'Pengaturan',      href: '/admin/settings',     icon: Settings, adminOnly: true },
    ],
  },
]

const LIBRARIAN_NAV = [
  {
    group: 'Utama',
    items: [
      { label: 'Dashboard',       href: '/admin',              icon: LayoutDashboard, exact: true },
      { label: 'Koleksi Buku',    href: '/admin/books',        icon: BookOpen },
      { label: 'Anggota',         href: '/admin/members',      icon: Users },
    ],
  },
  {
    group: 'Sirkulasi',
    items: [
      { label: 'Peminjaman',      href: '/admin/loans',        icon: BookMarked },
      { label: 'Pengembalian',    href: '/admin/returns',      icon: RotateCcw },
      { label: 'Denda',           href: '/admin/fines',        icon: Receipt },
      { label: 'Reservasi',       href: '/admin/reservations', icon: CalendarCheck },
    ],
  },
  {
    group: 'Sistem',
    items: [
      { label: 'Laporan',         href: '/admin/reports',      icon: BarChart3 },
    ],
  },
]

const MEMBER_NAV = [
  {
    group: 'Perpustakaan',
    items: [
      { label: 'Cari Buku (OPAC)', href: '/',                    icon: Search, exact: true },
      { label: 'Katalog',          href: '/catalog',             icon: BookOpen },
    ],
  },
  {
    group: 'Akun Saya',
    items: [
      { label: 'Dashboard',        href: '/member',              icon: LayoutDashboard, exact: true },
      { label: 'Riwayat Pinjam',   href: '/member/history',      icon: History },
      { label: 'Denda Saya',       href: '/member/fines',        icon: Receipt },
      { label: 'Reservasi Saya',   href: '/member/reservations', icon: CalendarCheck },
      { label: 'Profil Saya',      href: '/member/profile',      icon: User },
    ],
  },
]

function getNav(role) {
  if (role === 'admin')     return ADMIN_NAV
  if (role === 'librarian') return LIBRARIAN_NAV
  return MEMBER_NAV
}

// ── Sub-komponen NavItem ──────────────────────────────────────────────────────

function NavItem({ item, collapsed, pathname }) {
  const isActive = item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + '/')

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
        isActive
          ? 'bg-white/10 text-white shadow-sm'
          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
        collapsed && 'justify-center px-0 w-10 mx-auto',
      )}
    >
      {/* Active indicator bar */}
      {isActive && !collapsed && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-blue-400" />
      )}

      <item.icon
        size={18}
        className={cn(
          'flex-shrink-0 transition-colors',
          isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300',
        )}
      />

      {!collapsed && (
        <span className="truncate">{item.label}</span>
      )}

      {/* Tooltip saat collapsed */}
      {collapsed && (
        <div className="
          pointer-events-none absolute left-full ml-3 z-50
          whitespace-nowrap rounded-lg bg-slate-700 px-2.5 py-1.5
          text-xs text-white shadow-xl opacity-0 translate-x-1
          group-hover:opacity-100 group-hover:translate-x-0
          transition-all duration-150
        ">
          {item.label}
        </div>
      )}
    </Link>
  )
}

// ── Komponen utama Sidebar ────────────────────────────────────────────────────

export default function Sidebar({ role, collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const pathname  = usePathname()
  const navGroups = getNav(role)

  const roleMeta = {
    admin:     { label: 'Administrator', color: 'bg-violet-500' },
    librarian: { label: 'Pustakawan',    color: 'bg-blue-500'   },
    member:    { label: 'Anggota',       color: 'bg-emerald-500'},
  }[role] ?? { label: 'Pengguna', color: 'bg-slate-500' }

  const sidebarContent = (
    <div className="flex h-full flex-col">

      {/* ── Logo / Brand ─────────────────────────────────── */}
      <div className={cn(
        'flex h-16 flex-shrink-0 items-center border-b border-white/[0.06] px-4',
        collapsed ? 'justify-center' : 'gap-3',
      )}>
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-500/30">
          <Library size={19} className="text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-white leading-tight tracking-tight">SIPUS</p>
            <p className="text-[10px] text-slate-500 leading-tight truncate">Sistem Informasi Perpustakaan</p>
          </div>
        )}
        {/* Close button (mobile only) */}
        <button
          onClick={onCloseMobile}
          className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={15} />
        </button>
      </div>

      {/* ── Role badge ───────────────────────────────────── */}
      {!collapsed && (
        <div className="mx-4 mt-4">
          <div className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-2 border border-white/[0.06]">
            <span className={cn('h-2 w-2 rounded-full flex-shrink-0', roleMeta.color)} />
            <span className="text-xs font-medium text-slate-400 truncate">{roleMeta.label}</span>
          </div>
        </div>
      )}

      {/* ── Navigasi ─────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.group}>
            {/* Group label */}
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                {group.group}
              </p>
            )}
            {collapsed && <div className="mb-1.5 mx-auto h-px w-8 bg-white/[0.06]" />}

            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  collapsed={collapsed}
                  pathname={pathname}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ── Logout ───────────────────────────────────────── */}
      <div className={cn(
        'flex-shrink-0 border-t border-white/[0.06] p-3',
        collapsed && 'flex justify-center',
      )}>
        <LogoutButton
          variant="ghost"
          label={collapsed ? '' : 'Keluar'}
          icon={<LogOut size={16} />}
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium',
            'text-slate-500 hover:bg-white/5 hover:text-red-400 transition-colors w-full',
            collapsed && 'justify-center w-10 px-0',
          )}
        />
      </div>

      {/* ── Version ──────────────────────────────────────── */}
      {!collapsed && (
        <div className="px-4 py-2 border-t border-white/[0.04]">
          <p className="text-[9px] text-slate-700 text-center tracking-widest uppercase">
            SIPUS v1.0.0
          </p>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* ── Desktop sidebar ──────────────────────────────── */}
      <aside
        className={cn(
          'relative hidden lg:flex h-full flex-col bg-slate-900 flex-shrink-0',
          'transition-all duration-300 ease-in-out',
          collapsed ? 'w-[72px]' : 'w-[240px]',
        )}
      >
        {sidebarContent}

        {/* Toggle collapse button */}
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Perlebar sidebar' : 'Perkecil sidebar'}
          className={cn(
            'absolute -right-3 top-[4.5rem] z-10',
            'flex h-6 w-6 items-center justify-center',
            'rounded-full bg-slate-800 border border-slate-700 shadow-md',
            'text-slate-400 hover:text-white hover:border-slate-600 transition-all duration-200',
          )}
        >
          {collapsed
            ? <ChevronRight size={12} />
            : <ChevronLeft  size={12} />}
        </button>
      </aside>

      {/* ── Mobile sidebar (slide-in overlay) ────────────── */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-[260px] flex flex-col bg-slate-900',
          'lg:hidden transition-transform duration-300 ease-in-out',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
