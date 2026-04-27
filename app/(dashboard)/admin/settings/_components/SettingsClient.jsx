'use client'

// app/(dashboard)/admin/settings/_components/SettingsClient.jsx
// Komponen utama halaman Pengaturan — 4 tab

import { useState } from 'react'
import {
  Library, BookText, Users, Tag,
  ChevronRight,
} from 'lucide-react'
import TabPerpustakaan     from './TabPerpustakaan'
import TabAturanPeminjaman from './TabAturanPeminjaman'
import TabManajemenUser    from './TabManajemenUser'
import TabKategoriBuku     from './TabKategoriBuku'

const TABS = [
  {
    id:    'perpustakaan',
    label: 'Perpustakaan',
    desc:  'Profil & jam operasional',
    Icon:  Library,
  },
  {
    id:    'peminjaman',
    label: 'Aturan Peminjaman',
    desc:  'Durasi, denda & reservasi',
    Icon:  BookText,
  },
  {
    id:    'users',
    label: 'Manajemen User',
    desc:  'Admin & pustakawan',
    Icon:  Users,
  },
  {
    id:    'kategori',
    label: 'Kategori Buku',
    desc:  'Kelola klasifikasi koleksi',
    Icon:  Tag,
  },
]

export default function SettingsClient({
  initialSettings    = {},
  initialCategories  = [],
  currentUserId,
}) {
  const [activeTab, setActiveTab] = useState('perpustakaan')

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in">
      {/* Page header */}
      <div>
        <h1 className="page-title">Pengaturan Sistem</h1>
        <p className="page-subtitle">Konfigurasi perpustakaan, aturan peminjaman, user, dan kategori buku</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

        {/* ── Sidebar Tab Nav ──────────────────────────────── */}
        <nav className="card p-2 lg:col-span-1 lg:sticky lg:top-4">
          {TABS.map(tab => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${
                  active
                    ? 'bg-primary-50 text-primary-700 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  active ? 'bg-primary-100' : 'bg-gray-100'
                }`}>
                  <tab.Icon size={15} className={active ? 'text-primary-600' : 'text-gray-500'} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{tab.label}</p>
                  <p className="text-[11px] text-gray-400 truncate">{tab.desc}</p>
                </div>
                <ChevronRight
                  size={13}
                  className={`flex-shrink-0 transition-colors ${active ? 'text-primary-400' : 'text-gray-200'}`}
                />
              </button>
            )
          })}
        </nav>

        {/* ── Tab Content ──────────────────────────────────── */}
        <div className="lg:col-span-3">
          {activeTab === 'perpustakaan' && (
            <TabPerpustakaan settings={initialSettings} />
          )}
          {activeTab === 'peminjaman' && (
            <TabAturanPeminjaman settings={initialSettings} />
          )}
          {activeTab === 'users' && (
            <TabManajemenUser currentUserId={currentUserId} />
          )}
          {activeTab === 'kategori' && (
            <TabKategoriBuku initialCategories={initialCategories} />
          )}
        </div>

      </div>
    </div>
  )
}
