'use client'
import toast from 'react-hot-toast'

// app/(dashboard)/admin/members/_components/MemberFormModal.jsx
// Modal Tambah / Edit Anggota — react-hook-form + zod + Server Action
// Tambah anggota baru: otomatis buat akun Supabase Auth (password = NIM)

import { useEffect, useState, useTransition } from 'react'
import { useForm }          from 'react-hook-form'
import { zodResolver }      from '@hookform/resolvers/zod'
import { z }                from 'zod'
import {
  X, Users, Loader2, Save, AlertCircle,
  Mail, Phone, MapPin, Hash, ShieldCheck, KeyRound,
} from 'lucide-react'
import { cn }                from '@/lib/utils'
import { createMember, updateMember } from '@/lib/actions/members'

// ── Skema validasi ────────────────────────────────────────────────────────────

const memberSchema = z.object({
  name:    z.string().min(2, 'Nama minimal 2 karakter').max(200),
  nim:     z.string().max(30, 'NIM/ID maks 30 karakter').optional().or(z.literal('')),
  email:   z.string().email('Format email tidak valid').max(200),
  phone:   z.string().max(20, 'No HP maks 20 karakter').optional().or(z.literal('')),
  address: z.string().max(500, 'Alamat maks 500 karakter').optional().or(z.literal('')),
  status:  z.enum(['active', 'inactive', 'blocked']),
})

// ── Field wrapper ─────────────────────────────────────────────────────────────

function Field({ label, required, error, hint, icon: Icon, children }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
        {Icon && <Icon size={11} className="text-slate-400" />}
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
      {error && (
        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-600">
          <AlertCircle size={10} /> {error}
        </p>
      )}
    </div>
  )
}

const inputCls = (hasError) => cn(
  'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400',
  'focus:outline-none focus:ring-1 transition-all duration-150',
  hasError
    ? 'border-red-300 focus:border-red-400 focus:ring-red-300'
    : 'border-slate-200 focus:border-emerald-400 focus:ring-emerald-300',
)

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function MemberFormModal({ isOpen, onClose, onSaved, defaultValues }) {
  const isEdit = Boolean(defaultValues?.id)
  const [serverError, setServerError] = useState('')
  const [isPending, startTransition]  = useTransition()

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: '', nim: '', email: '', phone: '', address: '', status: 'active',
    },
  })

  const nimValue = watch('nim')

  useEffect(() => {
    if (isOpen) {
      reset(defaultValues
        ? {
            name:    defaultValues.name    ?? '',
            nim:     defaultValues.nim     ?? '',
            email:   defaultValues.email   ?? '',
            phone:   defaultValues.phone   ?? '',
            address: defaultValues.address ?? '',
            status:  defaultValues.status  ?? 'active',
          }
        : { name: '', nim: '', email: '', phone: '', address: '', status: 'active' }
      )
      setServerError('')
    }
  }, [isOpen, defaultValues, reset])

  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  const onSubmit = (data) => {
    setServerError('')
    startTransition(async () => {
      const result = isEdit
        ? await updateMember(defaultValues.id, data)
        : await createMember(data)

      if (result.error) { toast.error(result.error); setServerError(result.error); return }
      onSaved()
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden />

      {/* Panel */}
      <div className="relative z-10 my-4 w-full max-w-lg rounded-2xl bg-white shadow-2xl shadow-slate-300/50">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
              <Users size={18} className="text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                {isEdit ? 'Edit Anggota' : 'Tambah Anggota Baru'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEdit
                  ? `ID: ${defaultValues.id.slice(0, 8)}…`
                  : 'Akun login otomatis dibuat dengan password = NIM'
                }
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">

            {/* Server error */}
            {serverError && (
              <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
                <AlertCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{serverError}</p>
              </div>
            )}

            {/* Info akun (hanya saat tambah baru) */}
            {!isEdit && (
              <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                <KeyRound size={14} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-emerald-800">Akun Login Otomatis</p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Sistem akan membuat akun dengan email di bawah.{' '}
                    Password default:{' '}
                    <span className="font-mono font-bold">
                      {nimValue?.trim() || '(NIM)'}
                    </span>
                  </p>
                </div>
              </div>
            )}

            {/* Nama */}
            <Field label="Nama Lengkap" required error={errors.name?.message}>
              <input
                {...register('name')}
                placeholder="Masukkan nama lengkap"
                className={inputCls(!!errors.name)}
              />
            </Field>

            {/* NIM & Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="NIM / ID Anggota" icon={Hash} error={errors.nim?.message}
                hint={!isEdit ? 'Digunakan sebagai password awal' : undefined}>
                <input
                  {...register('nim')}
                  placeholder="Contoh: 2021010001"
                  className={inputCls(!!errors.nim)}
                />
              </Field>

              <Field label="Email" required icon={Mail} error={errors.email?.message}>
                <input
                  {...register('email')}
                  type="email"
                  placeholder="email@example.com"
                  disabled={isEdit}
                  className={cn(inputCls(!!errors.email), isEdit && 'opacity-60 cursor-not-allowed')}
                />
              </Field>
            </div>

            {/* No HP */}
            <Field label="No. HP / WhatsApp" icon={Phone} error={errors.phone?.message}>
              <input
                {...register('phone')}
                placeholder="08xxxxxxxxxx"
                className={inputCls(!!errors.phone)}
              />
            </Field>

            {/* Alamat */}
            <Field label="Alamat" icon={MapPin} error={errors.address?.message}>
              <textarea
                {...register('address')}
                rows={2}
                placeholder="Alamat lengkap (opsional)"
                className={cn(inputCls(!!errors.address), 'resize-none')}
              />
            </Field>

            {/* Status */}
            <Field label="Status Keanggotaan" icon={ShieldCheck} required error={errors.status?.message}>
              <select {...register('status')} className={inputCls(!!errors.status)}>
                <option value="active">Aktif</option>
                <option value="inactive">Non-aktif</option>
                <option value="blocked">Diblokir</option>
              </select>
            </Field>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 active:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              {isPending
                ? <><Loader2 size={14} className="animate-spin" /> Menyimpan…</>
                : <><Save size={14} /> {isEdit ? 'Simpan Perubahan' : 'Tambah Anggota'}</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
