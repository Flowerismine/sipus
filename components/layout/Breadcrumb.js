'use client'
// components/layout/Breadcrumb.js

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, Home } from 'lucide-react'

const routeLabels = {
  dashboard:    'Dashboard',
  books:        'Katalog Buku',
  members:      'Anggota',
  loans:        'Peminjaman',
  fines:        'Denda',
  reservations: 'Reservasi',
  reports:      'Laporan',
  settings:     'Pengaturan',
  profile:      'Profil',
  new:          'Tambah Baru',
}

export default function Breadcrumb() {
  const pathname = usePathname()
  const parts = pathname.split('/').filter(Boolean)

  // Bangun breadcrumb items
  const crumbs = parts.map((part, i) => {
    const href  = '/' + parts.slice(0, i + 1).join('/')
    // UUID = detail page
    const label = /^[0-9a-f-]{36}$/.test(part)
      ? 'Detail'
      : (routeLabels[part] || part)
    const isLast = i === parts.length - 1
    return { label, href, isLast }
  })

  // Jangan tampilkan kalau hanya 1 level
  if (crumbs.length <= 1) return null

  return (
    <nav aria-label="breadcrumb" className="flex items-center gap-1 text-xs text-gray-400 mb-4 flex-wrap">
      <Link href="/dashboard" className="flex items-center gap-1 hover:text-primary-600 transition-colors">
        <Home size={12} />
        <span>Home</span>
      </Link>
      {crumbs.map(({ label, href, isLast }) => (
        <span key={href} className="flex items-center gap-1">
          <ChevronRight size={11} className="text-gray-300" />
          {isLast ? (
            <span className="text-gray-600 font-medium">{label}</span>
          ) : (
            <Link href={href} className="hover:text-primary-600 transition-colors">
              {label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  )
}
