'use client'

// app/(auth)/register/page.jsx
// Halaman registrasi anggota SIPUS — role default: member

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Eye, EyeOff, BookOpen, UserPlus,
  CheckCircle2, AlertCircle,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

const registerSchema = z
  .object({
    name:            z.string().min(2, 'Nama minimal 2 karakter').max(200),
    nim:             z.string().max(50).optional().or(z.literal('')),
    phone:           z.string().max(20).optional().or(z.literal('')),
    email:           z.string().email('Format email tidak valid'),
    password:        z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
  })

// ── Strength meter ────────────────────────────────────────────
function getPasswordStrength(password) {
  let score = 0
  if (!password) return { score: 0, label: '', color: '' }
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  const map = [
    { score: 1, label: 'Lemah',   color: 'bg-red-500'    },
    { score: 2, label: 'Cukup',   color: 'bg-yellow-500' },
    { score: 3, label: 'Kuat',    color: 'bg-blue-400'   },
    { score: 4, label: 'Sangat Kuat', color: 'bg-emerald-400' },
  ]
  return map[score - 1] ?? { score: 0, label: '', color: '' }
}

export default function RegisterPage() {
  const router = useRouter()
  const [showPass, setShowPass]       = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading]         = useState(false)
  const [done, setDone]               = useState(false)
  const [authError, setAuthError]     = useState('')
  const [passwordVal, setPasswordVal] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(registerSchema) })

  const currentPassword = watch('password', '')
  const strength = getPasswordStrength(currentPassword)

  const onSubmit = async ({ name, nim, phone, email, password }) => {
    setLoading(true)
    setAuthError('')

    try {
      // 1. Buat akun Supabase Auth (role default = member)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, role: 'member' },
        },
      })
      if (authError) throw authError

      // 2. Buat record di tabel members
      if (authData.user) {
        const { error: memberError } = await supabase.from('members').insert([
          {
            user_id:      authData.user.id,
            name,
            nim:          nim || null,
            phone:        phone || null,
            email,
            status:       'active',
            member_since: new Date().toISOString().split('T')[0],
          },
        ])
        if (memberError) {
          // Akun auth sudah terbuat, log error tapi lanjutkan
          console.error('[register] Error creating member record:', memberError.message)
        }
      }

      setDone(true)
      toast.success('Pendaftaran berhasil!')
    } catch (err) {
      const msg = err.message.includes('already registered')
        ? 'Email sudah terdaftar. Silakan login.'
        : err.message.includes('Password should be')
        ? 'Password terlalu lemah. Gunakan min. 8 karakter dengan huruf besar dan angka.'
        : err.message
      setAuthError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  // ── Tampilan setelah berhasil ─────────────────────────────
  if (done) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-4">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute -bottom-20 right-1/4 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl" />
        </div>
        <div className="relative w-full max-w-[420px] animate-fade-in text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 ring-1 ring-emerald-400/30">
            <CheckCircle2 size={40} className="text-emerald-400" />
          </div>
          <h2 className="mb-2 text-2xl font-bold text-white">Pendaftaran Berhasil!</h2>
          <p className="mb-2 text-blue-200/70 text-sm">
            Akun Anda telah dibuat. Cek inbox email untuk verifikasi.
          </p>
          <p className="mb-8 text-blue-200/50 text-xs">
            Jika tidak ada email masuk, periksa folder Spam.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-primary-500 active:scale-[0.98]"
          >
            Masuk Sekarang
          </Link>
        </div>
      </div>
    )
  }

  // ── Form ──────────────────────────────────────────────────
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 px-4 py-8">

      {/* Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(to right, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative w-full max-w-[420px] animate-fade-in">

        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 shadow-2xl ring-1 ring-white/20 backdrop-blur-sm">
            <BookOpen size={30} className="text-white" strokeWidth={1.5} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">SiPus</h1>
          <p className="mt-1.5 text-sm text-blue-200/70">Daftar sebagai Anggota</p>
        </div>

        {/* Card */}
        <div className="rounded-3xl bg-white/10 p-8 shadow-2xl shadow-black/30 ring-1 ring-white/15 backdrop-blur-xl">

          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white">Buat Akun Baru</h2>
            <p className="mt-1 text-sm text-blue-200/60">
              Isi data di bawah untuk mendaftar
            </p>
          </div>

          {/* Error */}
          {authError && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-3 text-sm text-red-200">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

            {/* Nama */}
            <Field label="Nama Lengkap" required error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Nama lengkap Anda"
                hasError={!!errors.name}
                {...register('name')}
              />
            </Field>

            {/* NIM */}
            <Field label="NIM / ID Mahasiswa" error={errors.nim?.message}>
              <Input
                id="nim"
                placeholder="Opsional"
                hasError={false}
                {...register('nim')}
              />
            </Field>

            {/* Phone */}
            <Field label="Nomor Telepon" error={errors.phone?.message}>
              <Input
                id="phone"
                type="tel"
                placeholder="08xx-xxxx-xxxx (Opsional)"
                hasError={false}
                {...register('phone')}
              />
            </Field>

            {/* Email */}
            <Field label="Email" required error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                hasError={!!errors.email}
                {...register('email')}
              />
            </Field>

            {/* Password */}
            <Field label="Password" required error={errors.password?.message}>
              <div className="relative">
                <Input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Min. 8 karakter"
                  hasError={!!errors.password}
                  className="pr-11"
                  {...register('password')}
                />
                <TogglePass show={showPass} onToggle={() => setShowPass((v) => !v)} />
              </div>
              {/* Strength bar */}
              {currentPassword && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          i <= strength.score ? strength.color : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  {strength.label && (
                    <p className="text-xs text-blue-200/50">
                      Kekuatan:{' '}
                      <span className="font-medium text-blue-200/80">{strength.label}</span>
                    </p>
                  )}
                </div>
              )}
            </Field>

            {/* Konfirmasi password */}
            <Field label="Konfirmasi Password" required error={errors.confirmPassword?.message}>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Ulangi password"
                  hasError={!!errors.confirmPassword}
                  className="pr-11"
                  {...register('confirmPassword')}
                />
                <TogglePass show={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />
              </div>
            </Field>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="
                mt-1 flex w-full items-center justify-center gap-2 rounded-xl
                bg-primary-600 px-4 py-3 text-sm font-semibold text-white
                shadow-lg shadow-primary-900/40 transition
                hover:bg-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-400
                active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60
              "
            >
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Mendaftar...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Daftar Sekarang
                </>
              )}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-white/30">atau</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <p className="text-center text-sm text-blue-200/60">
            Sudah punya akun?{' '}
            <Link href="/login" className="font-medium text-blue-300 transition hover:text-white">
              Masuk di sini
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-blue-300/30">
          © {new Date().getFullYear()} SIPUS · Perpustakaan Digital
        </p>
      </div>
    </div>
  )
}

// ── Sub-komponen ──────────────────────────────────────────────

function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-blue-100">
        {label}{' '}
        {required && <span className="text-red-400">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-300">{error}</p>}
    </div>
  )
}

import { forwardRef } from 'react'

const Input = forwardRef(function Input(
  { hasError, className = '', ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={`
        w-full rounded-xl border bg-white/10 px-4 py-2.5 text-sm text-white
        placeholder:text-white/30 backdrop-blur-sm transition
        focus:outline-none focus:ring-2
        ${hasError
          ? 'border-red-500/60 focus:ring-red-500/40'
          : 'border-white/15 focus:border-white/30 focus:ring-white/20'}
        ${className}
      `}
      {...props}
    />
  )
})

function TogglePass({ show, onToggle }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white/70"
    >
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  )
}
