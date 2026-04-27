'use client'

// app/(dashboard)/admin/fines/_components/FineDetailClient.jsx
// Detail denda + form konfirmasi pembayaran

import { useState, useTransition } from 'react'
import { useRouter }                from 'next/navigation'
import Link                         from 'next/link'
import {
  CheckCircle2, AlertTriangle, Loader2, Banknote,
  BookOpen, User, Calendar, Clock, Hash, Phone,
  Mail, ShieldX, ShieldCheck, ArrowRight, CreditCard,
  ReceiptText, BadgeCheck,
} from 'lucide-react'
import { cn }      from '@/lib/utils'
import { payFine } from '@/lib/actions/fines'

// ── Utils ─────────────────────────────────────────────────────────────────────

function formatRupiah(n) {
  return `Rp ${Number(n ?? 0).toLocaleString('id-ID')}`
}

function formatDate(d, opts = {}) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', ...opts,
  })
}

// ── Komponen informasi ────────────────────────────────────────────────────────

function InfoRow({ label, value, mono = false, className = '' }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="text-xs font-medium text-slate-500 flex-shrink-0">{label}</span>
      <span className={cn('text-sm font-semibold text-slate-800 text-right', mono && 'font-mono', className)}>
        {value ?? '—'}
      </span>
    </div>
  )
}

// ── Payment form ──────────────────────────────────────────────────────────────

function PaymentForm({ fine, onSuccess }) {
  const [method,    setMethod]    = useState('tunai')
  const [note,      setNote]      = useState('')
  const [paidAt,    setPaidAt]    = useState(new Date().toISOString().split('T')[0])
  const [error,     setError]     = useState('')
  const [isPending, start]        = useTransition()

  const handleSubmit = () => {
    if (!paidAt) { setError('Tanggal bayar wajib diisi.'); return }
    setError('')
    start(async () => {
      const res = await payFine(fine.id, { paidAt, paymentMethod: method, paymentNote: note })
      if (res.error) { setError(res.error); return }
      onSuccess(res)
    })
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <CreditCard size={16} className="text-amber-600" />
        <p className="text-sm font-bold text-slate-800">Form Pembayaran Denda</p>
      </div>

      <div className="p-5 space-y-5">
        {/* Nominal */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center">
          <p className="text-xs text-amber-600 font-medium">Nominal Denda</p>
          <p className="mt-1 text-3xl font-extrabold text-amber-800">{formatRupiah(fine.amount)}</p>
          <p className="mt-0.5 text-xs text-amber-600">{fine.reason}</p>
        </div>

        {/* Tanggal bayar */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Tanggal Pembayaran
          </label>
          <input
            type="date"
            value={paidAt}
            onChange={e => setPaidAt(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100 transition-all"
          />
        </div>

        {/* Metode pembayaran */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'tunai',    label: 'Tunai',    icon: '💵' },
              { value: 'transfer', label: 'Transfer',  icon: '🏦' },
              { value: 'qris',     label: 'QRIS',      icon: '📱' },
            ].map(m => (
              <button
                key={m.value}
                onClick={() => setMethod(m.value)}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 text-xs font-semibold transition-all',
                  method === m.value
                    ? 'border-amber-400 bg-amber-50 text-amber-700 shadow-sm'
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                )}
              >
                <span className="text-lg">{m.icon}</span>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Catatan / nomor referensi */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Catatan <span className="normal-case font-normal text-slate-400">(opsional)</span>
          </label>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={2}
            placeholder="No. referensi transfer, catatan kwitansi…"
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100 transition-all"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertTriangle size={14} /> {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isPending
            ? <><Loader2 size={15} className="animate-spin" /> Memproses…</>
            : <><CheckCircle2 size={15} /> Konfirmasi Pelunasan</>
          }
        </button>
      </div>
    </div>
  )
}

// ── Sukses view ───────────────────────────────────────────────────────────────

function SuccessView({ fine, result }) {
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
        <CheckCircle2 size={32} className="text-emerald-600" />
      </div>
      <h3 className="text-lg font-bold text-emerald-800">Pembayaran Berhasil!</h3>
      <p className="mt-1 text-sm text-emerald-700">
        {formatRupiah(fine.amount)} denda oleh{' '}
        <span className="font-semibold">{fine.members?.name}</span> telah dilunasi.
      </p>

      {result.memberUnblocked && (
        <div className="mx-auto mt-4 flex max-w-xs items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3">
          <ShieldCheck size={15} className="text-blue-600 flex-shrink-0" />
          <p className="text-xs font-medium text-blue-700 text-left">
            Anggota berhasil di-unblock. Dapat meminjam buku kembali.
          </p>
        </div>
      )}

      {result.remainingFines > 0 && (
        <div className="mx-auto mt-3 flex max-w-xs items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
          <AlertTriangle size={14} className="text-amber-600 flex-shrink-0" />
          <p className="text-xs font-medium text-amber-700 text-left">
            Masih ada {result.remainingFines} denda belum lunas untuk anggota ini.
          </p>
        </div>
      )}

      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/admin/fines"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-all"
        >
          Kembali ke Daftar Denda
        </Link>
        <Link
          href={`/admin/members/${fine.member_id}`}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all"
        >
          Profil Anggota <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  )
}

// ── Main FineDetailClient ─────────────────────────────────────────────────────

export default function FineDetailClient({ fine }) {
  const [payResult, setPayResult] = useState(null)

  const member = fine.members
  const book   = fine.loans?.books
  const loan   = fine.loans

  if (payResult) {
    return <SuccessView fine={fine} result={payResult} />
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
      {/* Kolom kiri: info */}
      <div className="space-y-4">

        {/* Status & nominal */}
        <div className={cn(
          'rounded-2xl border p-5 shadow-sm',
          fine.status === 'paid'
            ? 'border-emerald-200 bg-emerald-50'
            : 'border-red-100 bg-red-50'
        )}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {fine.status === 'paid' ? 'Denda Lunas' : 'Denda Belum Lunas'}
              </p>
              <p className={cn('mt-1 text-4xl font-extrabold', fine.status === 'paid' ? 'text-emerald-700' : 'text-red-700')}>
                {formatRupiah(fine.amount)}
              </p>
            </div>
            {fine.status === 'paid'
              ? <BadgeCheck size={40} className="text-emerald-400" />
              : <AlertTriangle size={40} className="text-red-300" />
            }
          </div>
          {fine.status === 'paid' && fine.paid_at && (
            <p className="mt-3 text-xs text-emerald-600">
              Dilunasi {formatDate(fine.paid_at)} via{' '}
              <span className="font-semibold uppercase">{fine.payment_method ?? 'tunai'}</span>
              {fine.payment_note && <> · {fine.payment_note}</>}
            </p>
          )}
        </div>

        {/* Info anggota */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <User size={14} className="text-slate-400" />
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Data Anggota</p>
            {member?.status === 'blocked' && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">
                <ShieldX size={9} /> Diblokir
              </span>
            )}
            {member?.status === 'active' && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                <ShieldCheck size={9} /> Aktif
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-50">
            <InfoRow label="Nama"   value={member?.name} />
            <InfoRow label="NIM"    value={member?.nim} mono />
            <InfoRow label="Email"  value={member?.email} />
            <InfoRow label="Telepon" value={member?.phone ?? '—'} />
          </div>
          <Link
            href={`/admin/members/${fine.member_id}`}
            className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline"
          >
            Lihat profil lengkap <ArrowRight size={11} />
          </Link>
        </div>

        {/* Info peminjaman & buku */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <BookOpen size={14} className="text-slate-400" />
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Data Peminjaman</p>
          </div>

          {book && (
            <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <div className="h-14 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-slate-200">
                {book.cover_url
                  ? <img src={book.cover_url} alt="" className="h-full w-full object-cover" />
                  : <div className="flex h-full w-full items-center justify-center"><BookOpen size={14} className="text-slate-400" /></div>
                }
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">{book.title}</p>
                <p className="text-xs text-slate-500">{book.author}</p>
              </div>
            </div>
          )}

          <div className="divide-y divide-slate-50">
            <InfoRow label="Tgl Pinjam"    value={formatDate(loan?.loan_date)} />
            <InfoRow label="Jatuh Tempo"   value={formatDate(loan?.due_date)} />
            <InfoRow label="Tgl Kembali"   value={formatDate(loan?.return_date)} />
            <InfoRow label="Jenis Denda"   value={fine.fine_type === 'late' ? 'Keterlambatan' : 'Kerusakan'} />
            <InfoRow label="Keterangan"    value={fine.reason} />
            <InfoRow label="Denda Dibuat"  value={formatDate(fine.created_at)} />
          </div>

          <Link
            href={`/admin/loans/${fine.loan_id}`}
            className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline"
          >
            Lihat detail peminjaman <ArrowRight size={11} />
          </Link>
        </div>
      </div>

      {/* Kolom kanan: form bayar atau status lunas */}
      <div>
        {fine.status === 'unpaid' ? (
          <PaymentForm fine={fine} onSuccess={setPayResult} />
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
                <ReceiptText size={18} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-800">Denda Telah Dilunasi</p>
                <p className="text-xs text-emerald-600">{formatDate(fine.paid_at)}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Nominal</span>
                <span className="font-bold text-emerald-700">{formatRupiah(fine.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Metode</span>
                <span className="font-semibold uppercase text-slate-700">{fine.payment_method ?? '—'}</span>
              </div>
              {fine.payment_note && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Catatan</span>
                  <span className="text-slate-700 text-right max-w-[160px]">{fine.payment_note}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
