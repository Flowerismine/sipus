'use client'

// app/(auth)/login/page.jsx
// Halaman login SIPUS — desain modern dengan animasi & role-aware redirect

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, BookOpen, LogIn, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

const loginSchema = z.object({
  email:    z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
})

export default function LoginPage() {
  const router        = useRouter()
  const searchParams  = useSearchParams()
  const [showPass, setShowPass]   = useState(false)
  const [loading, setLoading]     = useState(false)
  const [authError, setAuthError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) })

  const onSubmit = async ({ email, password }) => {
    setLoading(true)
    setAuthError('')

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error

      const role     = data.user?.user_metadata?.role ?? 'member'
      const isStaff  = role === 'admin' || role === 'librarian'
      const redirect  = searchParams.get('redirect')

      toast.success(`Selamat datang, ${data.user?.user_metadata?.name ?? email.split('@')[0]}!`)

      // Role-aware redirect
      if (redirect && !redirect.startsWith('/login') && !redirect.startsWith('/register')) {
        router.push(redirect)
      } else {
        router.push(isStaff ? '/admin' : '/dashboard/member')
      }

      router.refresh()
    } catch (err) {
      const msg =
        err.message === 'Invalid login credentials'
          ? 'Email atau password salah. Silakan coba lagi.'
          : err.message === 'Email not confirmed'
          ? 'Email belum diverifikasi. Cek inbox Anda.'
          : err.message
      setAuthError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-4">

      {/* ── Dekorasi background ─────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Orbs */}
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute top-1/2 -right-32 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 h-72 w-72 rounded-full bg-primary-500/15 blur-3xl" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(to right, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* ── Card container ──────────────────────────────────── */}
      <div className="relative w-full max-w-[420px] animate-fade-in">

        {/* Logo & judul */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 shadow-2xl shadow-blue-900/50 ring-1 ring-white/20 backdrop-blur-sm">
            <BookOpen size={30} className="text-white" strokeWidth={1.5} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">SiPus</h1>
          <p className="mt-1.5 text-sm text-blue-200/70">
            Sistem Informasi Perpustakaan
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl bg-white/10 p-8 shadow-2xl shadow-black/30 ring-1 ring-white/15 backdrop-blur-xl">

          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white">Masuk ke Akun</h2>
            <p className="mt-1 text-sm text-blue-200/60">
              Masukkan kredensial untuk melanjutkan
            </p>
          </div>

          {/* Error alert */}
          {authError && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-3 text-sm text-red-200">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

            {/* Email */}
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-blue-100"
                htmlFor="email"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="nama@email.com"
                className={`
                  w-full rounded-xl border bg-white/10 px-4 py-2.5 text-sm text-white
                  placeholder:text-white/30 backdrop-blur-sm transition
                  focus:outline-none focus:ring-2
                  ${errors.email
                    ? 'border-red-500/60 focus:ring-red-500/40'
                    : 'border-white/15 focus:border-white/30 focus:ring-white/20'
                  }
                `}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-300">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  className="text-sm font-medium text-blue-100"
                  htmlFor="password"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-blue-300/70 transition hover:text-blue-200"
                >
                  Lupa password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`
                    w-full rounded-xl border bg-white/10 px-4 py-2.5 pr-11 text-sm text-white
                    placeholder:text-white/30 backdrop-blur-sm transition
                    focus:outline-none focus:ring-2
                    ${errors.password
                      ? 'border-red-500/60 focus:ring-red-500/40'
                      : 'border-white/15 focus:border-white/30 focus:ring-white/20'
                    }
                  `}
                  {...register('password')}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white/70"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-300">{errors.password.message}</p>
              )}
            </div>

            {/* Tombol masuk */}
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
                  <svg
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Masuk...
                </>
              ) : (
                <>
                  <LogIn size={16} />
                  Masuk
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-white/30">atau</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <p className="text-center text-sm text-blue-200/60">
            Belum punya akun?{' '}
            <Link
              href="/register"
              className="font-medium text-blue-300 transition hover:text-white"
            >
              Daftar sebagai anggota
            </Link>
          </p>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-blue-300/30">
          © {new Date().getFullYear()} SIPUS · Perpustakaan Digital
        </p>
      </div>
    </div>
  )
}
