'use client'

// app/(dashboard)/admin/members/_components/MembersClient.jsx
// Layer interaktif: search, filter status, tabel anggota, pagination, modal

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Plus, Search, X, Eye, Pencil,
  Users, Loader2, ShieldAlert, ShieldCheck, UserMinus,
  ChevronRight,
} from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import MemberFormModal    from './MemberFormModal'

// ── URL filter hook ───────────────────────────────────────────────────────────

function useFilterNav() {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const navigate = useCallback((updates) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value === '' || value === null || value === undefined) params.delete(key)
      else params.set(key, String(value))
    }
    if (!('page' in updates)) params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }, [router, pathname, searchParams])

  return { navigate, isPending }
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

export function MemberStatusBadge({ status }) {
  const map = {
    active:   { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200',  dot: 'bg-emerald-500',  label: 'Aktif'     },
    inactive: { cls: 'bg-slate-100  text-slate-500  ring-slate-200',    dot: 'bg-slate-400',    label: 'Non-aktif' },
    blocked:  { cls: 'bg-red-50     text-red-700    ring-red-200',      dot: 'bg-red-500 animate-pulse', label: 'Diblokir' },
  }
  const s = map[status] ?? map.inactive
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
      s.cls
    )}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  )
}

// ── Avatar ────────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-violet-100 text-violet-700',
  'bg-amber-100 text-amber-700',
  'bg-teal-100 text-teal-700',
  'bg-rose-100 text-rose-700',
]

function Avatar({ name, idx = 0 }) {
  const cls = AVATAR_COLORS[idx % AVATAR_COLORS.length]
  return (
    <div className={cn(
      'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold',
      cls
    )}>
      {name?.charAt(0)?.toUpperCase() ?? '?'}
    </div>
  )
}

// ── Status filter tabs ────────────────────────────────────────────────────────

const STATUS_TABS = [
  { value: 'all',      label: 'Semua'     },
  { value: 'active',    label: 'Aktif'     },
  { value: 'inactive', label: 'Non-aktif' },
  { value: 'blocked', label: 'Diblokir'  },
]

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function MembersClient({
  initialMembers,
  initialCount,
  initialTotalPages,
  currentPage,
  currentSearch,
  currentStatus,
  summary,
}) {
  const { navigate, isPending } = useFilterNav()
  const [modalOpen,  setModalOpen]  = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [localSearch, setLocalSearch] = useState(currentSearch)

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    navigate({ search: localSearch })
  }
  const clearSearch = () => {
    setLocalSearch('')
    navigate({ search: '' })
  }
  const openAdd    = ()       => { setEditMember(null);   setModalOpen(true) }
  const openEdit   = (member) => { setEditMember(member); setModalOpen(true) }
  const closeModal = ()       => { setModalOpen(false);   setEditMember(null) }
  const handleSaved = ()      => { closeModal(); navigate({}) }

  // Pagination helpers
  const pageStart = initialCount === 0 ? 0 : (currentPage - 1) * 10 + 1
  const pageEnd   = Math.min(currentPage * 10, initialCount)

  return (
    <>
      {/* ── Status tabs ──────────────────────────────────── */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => navigate({ status: tab.value })}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
              currentStatus === tab.value
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            )}
          >
            {tab.label}
            {tab.value === 'blocked' && summary.blocked > 0 && (
              <span className="ml-1.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                {summary.blocked}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Toolbar ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
            placeholder="Cari nama, NIM, email…"
            className="
              w-full sm:w-72 rounded-xl border border-slate-200 bg-white
              py-2 pl-8.5 pr-8 text-sm text-slate-700 placeholder-slate-400
              focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-300
              transition-all
            "
          />
          {localSearch && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={13} />
            </button>
          )}
        </form>

        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700 active:bg-emerald-800 transition-colors flex-shrink-0"
        >
          <Plus size={15} />
          Tambah Anggota
        </button>
      </div>

      {/* ── Tabel ────────────────────────────────────────── */}
      <div className={cn(
        'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm relative',
        isPending && 'opacity-60 pointer-events-none'
      )}>
        {isPending && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50">
            <Loader2 size={24} className="animate-spin text-emerald-500" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {[
                  { label: 'Anggota',    w: '' },
                  { label: 'NIM / ID',   w: 'w-36' },
                  { label: 'Kontak',     w: 'w-52' },
                  { label: 'Status',     w: 'w-28' },
                  { label: 'Tgl Daftar', w: 'w-32' },
                  { label: 'Pinjaman',   w: 'w-24' },
                  { label: '',           w: 'w-20' },
                ].map(({ label, w }) => (
                  <th key={label} className={cn(
                    'px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500',
                    w
                  )}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {initialMembers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                        <Users size={26} strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-600">Tidak ada anggota ditemukan</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {currentSearch ? 'Coba ubah kata kunci pencarian' : 'Tambahkan anggota pertama'}
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                initialMembers.map((member, i) => {
                  const loanCount = member.loans?.[0]?.count ?? 0
                  return (
                    <tr key={member.id} className="group hover:bg-emerald-50/20 transition-colors duration-100">

                      {/* Anggota */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={member.name} idx={i} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate max-w-[200px]">
                              {member.name}
                            </p>
                            {member.address && (
                              <p className="text-xs text-slate-400 truncate max-w-[200px]">
                                {member.address}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* NIM */}
                      <td className="px-5 py-3">
                        <span className="font-mono text-xs font-medium text-slate-600">
                          {member.nim || <span className="text-slate-300">—</span>}
                        </span>
                      </td>

                      {/* Kontak */}
                      <td className="px-5 py-3">
                        <p className="text-xs text-slate-700 truncate max-w-[200px]">{member.email}</p>
                        {member.phone && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{member.phone}</p>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3">
                        <MemberStatusBadge status={member.status} />
                      </td>

                      {/* Tgl daftar */}
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {member.member_since
                          ? formatDate(member.member_since)
                          : formatDate(member.created_at)}
                      </td>

                      {/* Pinjaman */}
                      <td className="px-5 py-3">
                        <span className={cn(
                          'text-sm font-bold',
                          loanCount > 0 ? 'text-slate-700' : 'text-slate-300'
                        )}>
                          {loanCount}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link
                            href={`/admin/members/${member.id}`}
                            title="Lihat profil"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                          >
                            <Eye size={14} />
                          </Link>
                          <button
                            onClick={() => openEdit(member)}
                            title="Edit anggota"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                          >
                            <Pencil size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ─────────────────────────────────── */}
        {initialCount > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              Menampilkan {pageStart}–{pageEnd} dari {initialCount.toLocaleString('id-ID')} anggota
            </p>
            {initialTotalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => navigate({ page: currentPage - 1 })}
                  disabled={currentPage <= 1}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ‹
                </button>
                {Array.from({ length: Math.min(5, initialTotalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(currentPage - 2, initialTotalPages - 4)) + i
                  return (
                    <button
                      key={p}
                      onClick={() => navigate({ page: p })}
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-lg text-xs font-medium transition-colors',
                        p === currentPage
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 text-slate-500 hover:bg-slate-50'
                      )}
                    >
                      {p}
                    </button>
                  )
                })}
                <button
                  onClick={() => navigate({ page: currentPage + 1 })}
                  disabled={currentPage >= initialTotalPages}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ›
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Modal ────────────────────────────────────────── */}
      <MemberFormModal
        isOpen        = {modalOpen}
        onClose       = {closeModal}
        onSaved       = {handleSaved}
        defaultValues = {editMember}
      />
    </>
  )
}
