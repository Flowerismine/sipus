'use client'

// app/(dashboard)/admin/reports/_components/ReportsClient.jsx
// Laporan Interaktif — period selector, recharts, tabel, export CSV/print

import { useState, useTransition, useCallback } from 'react'
import {
  LineChart, Line,
  BarChart, Bar,
  PieChart, Pie, Cell, Legend,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  BarChart3, FileDown, Printer, CalendarRange,
  BookOpen, Users, AlertTriangle, PackageX,
  CheckCircle2, XCircle, Clock, Banknote, TrendingUp,
  RefreshCw,
} from 'lucide-react'
import {
  getLoanStats,
  getDailyLoans,
  exportLoansData,
} from '@/lib/actions/reports'
import { formatCurrency, formatDate, formatDateShort } from '@/lib/utils'
import { cn } from '@/lib/utils'

// ── Warna pie chart ───────────────────────────────────────────────────────────
const PIE_COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444',
  '#3b82f6', '#8b5cf6', '#14b8a6', '#f97316',
  '#ec4899', '#84cc16',
]

// ── Komponen tooltip kustom ───────────────────────────────────────────────────
function CustomTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-lg text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-bold">{formatter ? formatter(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  )
}

// ── Label custom pie ──────────────────────────────────────────────────────────
function renderPieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) {
  if (percent < 0.04) return null
  const RADIAN = Math.PI / 180
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

// ── Badge status ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    active:    'bg-blue-50 text-blue-700',
    overdue:   'bg-red-50 text-red-700',
    returned:  'bg-emerald-50 text-emerald-700',
    lost:      'bg-gray-100 text-gray-600',
    suspended: 'bg-orange-50 text-orange-700',
  }
  const label = {
    active: 'Dipinjam', overdue: 'Terlambat',
    returned: 'Dikembalikan', lost: 'Hilang', suspended: 'Ditangguhkan',
  }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', map[status] ?? 'bg-gray-50 text-gray-500')}>
      {label[status] ?? status}
    </span>
  )
}

// ── Periode pilihan cepat ─────────────────────────────────────────────────────
function getRange(type) {
  const now   = new Date()
  const pad   = d => d.toISOString().split('T')[0]
  if (type === 'week') {
    const start = new Date(now); start.setDate(now.getDate() - 6)
    return { startDate: pad(start), endDate: pad(now) }
  }
  if (type === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return { startDate: pad(start), endDate: pad(now) }
  }
  if (type === 'year') {
    const start = new Date(now.getFullYear(), 0, 1)
    return { startDate: pad(start), endDate: pad(now) }
  }
  return null
}

// ── Utilitas export CSV ───────────────────────────────────────────────────────
function downloadCSV(data, filename) {
  if (!data?.length) return
  const headers = [
    'ID', 'Tanggal Pinjam', 'Jatuh Tempo', 'Tanggal Kembali',
    'Status', 'Nama Anggota', 'NIM', 'Email',
    'Judul Buku', 'Pengarang', 'ISBN', 'Catatan',
  ]
  const rows = data.map(l => [
    l.id,
    l.loan_date,
    l.due_date,
    l.return_date ?? '',
    l.status,
    l.members?.name ?? '',
    l.members?.nim  ?? '',
    l.members?.email ?? '',
    l.books?.title  ?? '',
    l.books?.author ?? '',
    l.books?.isbn   ?? '',
    (l.notes ?? '').replace(/,/g, ';'),
  ])
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ═════════════════════════════════════════════════════════════════════════════
// Komponen utama
// ═════════════════════════════════════════════════════════════════════════════
export default function ReportsClient({ initialData }) {
  const [data,         setData]         = useState(initialData)
  const [activeTab,    setActiveTab]    = useState('overview')   // overview | tables
  const [periodType,   setPeriodType]   = useState('month')      // week | month | year | custom
  const [customStart,  setCustomStart]  = useState(initialData.period.startDate)
  const [customEnd,    setCustomEnd]    = useState(initialData.period.endDate)
  const [chartDays,    setChartDays]    = useState(30)
  const [isPending,    startTransition] = useTransition()
  const [isExporting,  setIsExporting]  = useState(false)

  // ── Refresh stats + daily chart saat periode berubah ─────────────────────
  const applyPeriod = useCallback((type, start, end) => {
    startTransition(async () => {
      const range  = type === 'custom' ? { startDate: start, endDate: end } : getRange(type)
      if (!range) return
      const days   = type === 'week' ? 7 : 30
      const [statsRes, dailyRes] = await Promise.all([
        getLoanStats(range.startDate, range.endDate),
        getDailyLoans(days),
      ])
      setData(prev => ({
        ...prev,
        stats:      statsRes.data  ?? prev.stats,
        dailyLoans: dailyRes.data  ?? prev.dailyLoans,
        period:     range,
      }))
      setChartDays(days)
    })
  }, [])

  const handlePeriodClick = (type) => {
    setPeriodType(type)
    if (type !== 'custom') applyPeriod(type, null, null)
  }

  const handleCustomApply = () => {
    if (customStart && customEnd && customStart <= customEnd) {
      applyPeriod('custom', customStart, customEnd)
    }
  }

  // ── Export CSV ────────────────────────────────────────────────────────────
  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const range = periodType === 'custom'
        ? { startDate: customStart, endDate: customEnd }
        : getRange(periodType) ?? data.period
      const res = await exportLoansData(range.startDate, range.endDate)
      if (res.data) {
        downloadCSV(res.data, `sipus-laporan-${range.startDate}-${range.endDate}.csv`)
      }
    } finally {
      setIsExporting(false)
    }
  }

  const { stats, dailyLoans, popularBooks, categories, monthlyFines,
          activeMembers, overdueLoans, neverBorrowed } = data

  // ── Ringkasan KPI ─────────────────────────────────────────────────────────
  const kpis = [
    {
      label: 'Total Peminjaman',
      value: stats?.total ?? 0,
      icon:  BookOpen,
      color: 'indigo',
      sub:   'dalam periode ini',
    },
    {
      label: 'Tepat Waktu',
      value: stats?.onTime ?? 0,
      icon:  CheckCircle2,
      color: 'emerald',
      sub:   stats?.returned
        ? `${Math.round((stats.onTime / stats.returned) * 100)}% dari yang kembali`
        : 'dari yang dikembalikan',
    },
    {
      label: 'Terlambat',
      value: stats?.late ?? 0,
      icon:  Clock,
      color: 'amber',
      sub:   `${stats?.overdue ?? 0} masih overdue`,
    },
    {
      label: 'Denda Terkumpul',
      value: formatCurrency(stats?.totalFines ?? 0),
      icon:  Banknote,
      color: 'red',
      sub:   `${formatCurrency(stats?.paidFines ?? 0)} sudah dibayar`,
    },
  ]

  const colorMap = {
    indigo:  { bg: 'bg-indigo-500',  ring: 'ring-indigo-100',  text: 'text-indigo-700',  light: 'bg-indigo-50'  },
    emerald: { bg: 'bg-emerald-500', ring: 'ring-emerald-100', text: 'text-emerald-700', light: 'bg-emerald-50' },
    amber:   { bg: 'bg-amber-500',   ring: 'ring-amber-100',   text: 'text-amber-700',   light: 'bg-amber-50'   },
    red:     { bg: 'bg-red-500',     ring: 'ring-red-100',     text: 'text-red-700',     light: 'bg-red-50'     },
  }

  return (
    <div className="space-y-6 animate-in print:space-y-4">

      {/* ── Header + Tombol Export ──────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <BarChart3 size={22} className="text-primary-600" />
            Laporan & Statistik
          </h1>
          <p className="page-subtitle">Monitoring aktivitas perpustakaan secara menyeluruh</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="btn btn-secondary flex items-center gap-2 text-sm"
          >
            {isExporting
              ? <RefreshCw size={15} className="animate-spin" />
              : <FileDown size={15} />
            }
            Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="btn btn-secondary flex items-center gap-2 text-sm"
          >
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      {/* ── Selector Periode ────────────────────────────────────────────── */}
      <div className="card p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <CalendarRange size={16} className="text-slate-400 flex-shrink-0" />
          <span className="text-sm font-medium text-slate-600">Periode:</span>

          {/* Tombol cepat */}
          {[
            { key: 'week',  label: 'Minggu Ini' },
            { key: 'month', label: 'Bulan Ini'  },
            { key: 'year',  label: 'Tahun Ini'  },
            { key: 'custom',label: 'Custom'     },
          ].map(p => (
            <button
              key={p.key}
              onClick={() => handlePeriodClick(p.key)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-all',
                periodType === p.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {p.label}
            </button>
          ))}

          {/* Custom range inputs */}
          {periodType === 'custom' && (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={customStart}
                onChange={e => setCustomStart(e.target.value)}
                className="input text-sm py-1.5"
              />
              <span className="text-slate-400 text-sm">s/d</span>
              <input
                type="date"
                value={customEnd}
                min={customStart}
                onChange={e => setCustomEnd(e.target.value)}
                className="input text-sm py-1.5"
              />
              <button
                onClick={handleCustomApply}
                disabled={isPending}
                className="btn btn-primary text-sm py-1.5 px-4"
              >
                {isPending ? <RefreshCw size={14} className="animate-spin" /> : 'Terapkan'}
              </button>
            </div>
          )}

          {/* Loading indicator */}
          {isPending && <RefreshCw size={14} className="animate-spin text-primary-500" />}
        </div>

        {/* Info range */}
        <p className="mt-2 text-xs text-slate-400">
          {data.period.startDate === data.period.endDate
            ? `Data untuk ${formatDate(data.period.startDate)}`
            : `Data dari ${formatDate(data.period.startDate)} sampai ${formatDate(data.period.endDate)}`
          }
        </p>
      </div>

      {/* ── KPI Cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(kpi => {
          const c = colorMap[kpi.color]
          return (
            <div key={kpi.label}
              className={cn('relative overflow-hidden rounded-2xl bg-white p-5 ring-1', c.ring)}>
              <div className={cn('absolute -right-4 -top-4 h-20 w-20 rounded-full opacity-[0.07]', c.bg)} />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 truncate">
                    {kpi.label}
                  </p>
                  <p className={cn('mt-1.5 text-2xl font-bold font-display truncate', c.text)}>
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
                </div>
                <div className={cn('flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl shadow-sm', c.bg)}>
                  <kpi.icon size={20} className="text-white" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Tab navigasi ─────────────────────────────────────────────────── */}
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 w-fit print:hidden">
        {[
          { key: 'overview', label: 'Grafik & Overview' },
          { key: 'tables',   label: 'Tabel Detail'      },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium transition-all',
              activeTab === t.key
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          TAB: GRAFIK
          ════════════════════════════════════════════════════════════════════ */}
      {(activeTab === 'overview') && (
        <div className="space-y-6">

          {/* Line chart — peminjaman per hari */}
          <div className="card p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Peminjaman Per Hari</h2>
                <p className="text-xs text-slate-400">{chartDays} hari terakhir</p>
              </div>
              <TrendingUp size={18} className="text-slate-300" />
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyLoans} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  interval={chartDays === 7 ? 0 : Math.floor(dailyLoans.length / 6)}
                />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Peminjaman"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#6366f1' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Bar chart — top 10 buku */}
          <div className="card p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Top 10 Buku Terpopuler</h2>
                <p className="text-xs text-slate-400">Berdasarkan total peminjaman</p>
              </div>
              <BookOpen size={18} className="text-slate-300" />
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={popularBooks.slice(0, 10)}
                layout="vertical"
                margin={{ top: 0, right: 24, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="title"
                  width={130}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  tickFormatter={v => v.length > 22 ? v.slice(0, 22) + '…' : v}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  formatter={v => [v, 'Dipinjam']}
                  labelFormatter={label => label}
                />
                <Bar dataKey="count" name="Dipinjam" fill="#6366f1" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {popularBooks.slice(0, 10).map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#eab308' : i === 1 ? '#94a3b8' : i === 2 ? '#f97316' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Baris 2 kolom: pie + bar denda */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Pie chart — distribusi per kategori */}
            <div className="card p-6">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-slate-900">Distribusi Per Kategori</h2>
                <p className="text-xs text-slate-400">Peminjaman berdasarkan kategori buku</p>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={categories}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    dataKey="value"
                    nameKey="name"
                    labelLine={false}
                    label={renderPieLabel}
                  >
                    {categories.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={v => <span className="text-[11px] text-slate-600">{v}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Bar chart — denda per bulan */}
            <div className="card p-6">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-slate-900">Denda Per Bulan</h2>
                <p className="text-xs text-slate-400">12 bulan terakhir (Rp)</p>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthlyFines} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                  />
                  <Tooltip
                    content={<CustomTooltip formatter={v => formatCurrency(v)} />}
                  />
                  <Legend
                    iconType="square"
                    iconSize={10}
                    formatter={v => <span className="text-[11px] text-slate-600">{v}</span>}
                  />
                  <Bar dataKey="paid"   name="Lunas"    fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={28} stackId="a" />
                  <Bar dataKey="unpaid" name="Belum Bayar" fill="#f59e0b" radius={[3, 3, 0, 0]} maxBarSize={28} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB: TABEL DETAIL
          ════════════════════════════════════════════════════════════════════ */}
      {(activeTab === 'tables') && (
        <div className="space-y-6">

          {/* Buku paling populer */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
              <BookOpen size={18} className="text-indigo-500" />
              <div>
                <h2 className="font-semibold text-slate-900">Buku Paling Populer</h2>
                <p className="text-xs text-slate-400">Top 10 berdasarkan total peminjaman</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-8">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Judul</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Pengarang</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Kategori</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Dipinjam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {popularBooks.map((book, i) => (
                    <tr key={book.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <span className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                          i === 0 ? 'bg-yellow-100 text-yellow-700' :
                          i === 1 ? 'bg-slate-100 text-slate-600' :
                          i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-400',
                        )}>{i + 1}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800 truncate max-w-[200px]">{book.title}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-500 truncate max-w-[160px]">{book.author}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          {book.book_categories?.name ?? '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-indigo-600">{book.count}×</td>
                    </tr>
                  ))}
                  {popularBooks.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">Belum ada data peminjaman</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Anggota paling aktif */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
              <Users size={18} className="text-emerald-500" />
              <div>
                <h2 className="font-semibold text-slate-900">Anggota Paling Aktif</h2>
                <p className="text-xs text-slate-400">Top 10 anggota dengan peminjaman terbanyak</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-8">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Nama</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">NIM</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Pinjam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {activeMembers.map((m, i) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-slate-400">{i + 1}</td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-800">{m.name}</p>
                          <p className="text-[11px] text-slate-400">{m.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{m.nim}</td>
                      <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">{m.count}×</td>
                    </tr>
                  ))}
                  {activeMembers.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">Belum ada data</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buku overdue saat ini */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
              <AlertTriangle size={18} className="text-red-500" />
              <div>
                <h2 className="font-semibold text-slate-900">Peminjaman Terlambat Saat Ini</h2>
                <p className="text-xs text-slate-400">
                  {overdueLoans.length} buku belum dikembalikan dan melewati jatuh tempo
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Buku</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Peminjam</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Tgl Pinjam</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Jatuh Tempo</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Hari Telat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {overdueLoans.map(loan => (
                    <tr key={loan.id} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800 truncate max-w-[180px]">{loan.books?.title}</p>
                        <p className="text-[11px] text-slate-400">{loan.books?.author}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-700">{loan.members?.name}</p>
                        <p className="text-[11px] text-slate-400">{loan.members?.nim}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDateShort(loan.loan_date)}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDateShort(loan.due_date)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                          {loan.daysOverdue}h
                        </span>
                      </td>
                    </tr>
                  ))}
                  {overdueLoans.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center">
                        <CheckCircle2 size={24} className="mx-auto mb-2 text-emerald-400" />
                        <p className="text-sm text-slate-400">Tidak ada peminjaman terlambat 🎉</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buku tidak pernah dipinjam */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
              <PackageX size={18} className="text-slate-400" />
              <div>
                <h2 className="font-semibold text-slate-900">Buku Tidak Pernah Dipinjam</h2>
                <p className="text-xs text-slate-400">
                  {neverBorrowed.length} judul — perlu promosi atau evaluasi koleksi
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Judul</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Pengarang</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Kategori</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Tahun</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Rak</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Eksemplar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {neverBorrowed.map(book => (
                    <tr key={book.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800 truncate max-w-[200px]">{book.title}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-500 truncate max-w-[160px]">{book.author}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {book.book_categories?.name ?? 'Tanpa Kategori'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{book.year ?? '-'}</td>
                      <td className="px-4 py-3 text-slate-400 font-mono text-xs">{book.rack_location ?? '-'}</td>
                      <td className="px-4 py-3 text-right text-slate-600 font-medium">{book.total_stock}</td>
                    </tr>
                  ))}
                  {neverBorrowed.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">Semua buku pernah dipinjam</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Print-only: tampilkan semua sekaligus ─────────────────────────── */}
      <div className="hidden print:block space-y-8">
        <p className="text-xs text-slate-400 border-t pt-4">
          Dicetak: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          &nbsp;— Sistem Informasi Perpustakaan (SIPUS)
        </p>
      </div>
    </div>
  )
}
