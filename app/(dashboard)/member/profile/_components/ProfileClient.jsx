'use client'

// app/(dashboard)/member/profile/_components/ProfileClient.jsx
// Client Component — form edit profil & ganti password

import { useState, useTransition } from 'react'
import { Pencil, Lock, Save, X, Eye, EyeOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

// ─── Alert inline ────────────────────────────────────────────────────────────
function InlineAlert({ type, message }) {
  if (!message) return null
  const cfg = {
    success: 'bg-green-50 border-green-200 text-green-700',
    error:   'bg-red-50 border-red-200 text-red-700',
  }
  return (
    <div className={`flex items-center gap-2 p-3 rounded-lg border text-sm ${cfg[type]}`}>
      {type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
      {message}
    </div>
  )
}

// ─── Input field ─────────────────────────────────────────────────────────────
function Field({ label, name, value, onChange, type = 'text', placeholder, readOnly, hint }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        readOnly={readOnly}
        className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none transition-colors ${
          readOnly
            ? 'bg-gray-50 border-gray-200 text-gray-500 cursor-default'
            : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
        }`}
      />
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  )
}

// ─── Form Edit Profil ─────────────────────────────────────────────────────────
function EditProfileForm({ member, onSuccess }) {
  const [form, setForm]     = useState({ phone: member.phone ?? '', address: member.address ?? '' })
  const [result, setResult] = useState(null)
  const [pending, start]    = useTransition()

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setResult(null)
    start(async () => {
      const sb = supabase
      const { error } = await sb
        .from('members')
        .update({ phone: form.phone || null, address: form.address || null })
        .eq('id', member.id)

      if (error) {
        setResult({ type: 'error', message: 'Gagal menyimpan: ' + error.message })
      } else {
        setResult({ type: 'success', message: 'Profil berhasil diperbarui.' })
        onSuccess?.()
        toast.success('Profil diperbarui!')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <InlineAlert {...(result ?? {})} />
      <Field
        label="No. HP"
        name="phone"
        value={form.phone}
        onChange={handleChange}
        placeholder="Contoh: 08123456789"
        hint="Nomor HP yang bisa dihubungi."
      />
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Alamat</label>
        <textarea
          name="address"
          value={form.address}
          onChange={handleChange}
          placeholder="Alamat lengkap..."
          rows={3}
          className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Simpan Perubahan
      </button>
    </form>
  )
}

// ─── Form Ganti Password ──────────────────────────────────────────────────────
function ChangePasswordForm() {
  const [form, setForm]       = useState({ current: '', newPass: '', confirm: '' })
  const [show, setShow]       = useState({ current: false, newPass: false, confirm: false })
  const [result, setResult]   = useState(null)
  const [pending, start]      = useTransition()

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  const toggle = (field) => setShow(prev => ({ ...prev, [field]: !prev[field] }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setResult(null)

    if (form.newPass.length < 6) {
      setResult({ type: 'error', message: 'Password baru minimal 6 karakter.' })
      return
    }
    if (form.newPass !== form.confirm) {
      setResult({ type: 'error', message: 'Konfirmasi password tidak cocok.' })
      return
    }

    start(async () => {
      // Verifikasi password lama dengan sign-in ulang
      const sb = supabase
      const { data: userData } = await sb.auth.getUser()
      const email = userData.user?.email

      if (!email) {
        setResult({ type: 'error', message: 'Tidak dapat memverifikasi sesi.' })
        return
      }

      // Coba login dengan password lama
      const { error: signInErr } = await sb.auth.signInWithPassword({ email, password: form.current })
      if (signInErr) {
        setResult({ type: 'error', message: 'Password saat ini tidak benar.' })
        return
      }

      // Update password
      const { error: updateErr } = await sb.auth.updateUser({ password: form.newPass })
      if (updateErr) {
        setResult({ type: 'error', message: 'Gagal mengganti password: ' + updateErr.message })
      } else {
        setResult({ type: 'success', message: 'Password berhasil diubah.' })
        setForm({ current: '', newPass: '', confirm: '' })
        toast.success('Password berhasil diubah!')
      }
    })
  }

  const PasswordField = ({ label, name, value }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <div className="relative">
        <input
          type={show[name] ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={handleChange}
          className="w-full px-3.5 py-2.5 pr-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
        <button
          type="button"
          onClick={() => toggle(name)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {show[name] ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <InlineAlert {...(result ?? {})} />
      <PasswordField label="Password Saat Ini" name="current" value={form.current} />
      <PasswordField label="Password Baru" name="newPass" value={form.newPass} />
      <PasswordField label="Konfirmasi Password Baru" name="confirm" value={form.confirm} />
      <p className="text-xs text-gray-400">Minimal 6 karakter.</p>
      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 px-4 py-2.5 bg-gray-800 text-white text-sm font-semibold rounded-lg hover:bg-gray-900 disabled:opacity-60 transition-colors"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
        Ganti Password
      </button>
    </form>
  )
}

// ─── Main Client Component ───────────────────────────────────────────────────
export default function ProfileClient({ member, email }) {
  const [editOpen, setEditOpen]     = useState(false)
  const [passwordOpen, setPassOpen] = useState(false)

  const memberStatusMap = {
    active:    { label: 'Aktif',         cls: 'bg-green-100 text-green-700' },
    inactive:  { label: 'Tidak Aktif',   cls: 'bg-gray-100 text-gray-600' },
    suspended: { label: 'Ditangguhkan',  cls: 'bg-red-100 text-red-700' },
    expired:   { label: 'Kedaluwarsa',   cls: 'bg-yellow-100 text-yellow-700' },
  }
  const statusCfg = memberStatusMap[member?.status] ?? memberStatusMap.inactive

  return (
    <div className="space-y-6">

      {/* ── Kartu Info Anggota ────────────────────────────── */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center text-white text-xl font-bold mb-3">
              {(member?.name ?? 'A').charAt(0).toUpperCase()}
            </div>
            <h2 className="text-xl font-bold">{member?.name ?? '-'}</h2>
            {member?.nim && (
              <p className="text-blue-200 text-sm mt-0.5">NIM: {member.nim}</p>
            )}
            <p className="text-blue-200 text-sm">{email}</p>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusCfg.cls}`}>
            {statusCfg.label}
          </span>
        </div>
        <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-blue-200 text-xs">No. HP</p>
            <p className="font-medium">{member?.phone ?? '-'}</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs">Anggota Sejak</p>
            <p className="font-medium">
              {member?.member_since
                ? new Date(member.member_since).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                : '-'
              }
            </p>
          </div>
          <div className="col-span-2">
            <p className="text-blue-200 text-xs">Alamat</p>
            <p className="font-medium">{member?.address ?? '-'}</p>
          </div>
        </div>
      </div>

      {/* ── Accordion: Edit Profil ────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setEditOpen(v => !v)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Pencil size={18} className="text-blue-500" />
            <span className="font-semibold text-gray-800">Edit Profil</span>
          </div>
          <span className="text-gray-400 text-xs">{editOpen ? '▲' : '▼'}</span>
        </button>
        {editOpen && member && (
          <div className="px-5 pb-5 border-t border-gray-100">
            <p className="text-xs text-gray-400 mt-3 mb-4">
              Nama, NIM, dan email hanya bisa diubah oleh admin. Kamu bisa memperbarui nomor HP dan alamat.
            </p>
            <div className="space-y-3 mb-5">
              <Field label="Nama Lengkap" value={member.name} readOnly />
              {member.nim && <Field label="NIM" value={member.nim} readOnly />}
              <Field label="Email" value={email} readOnly />
            </div>
            <EditProfileForm member={member} onSuccess={() => setEditOpen(false)} />
          </div>
        )}
      </div>

      {/* ── Accordion: Ganti Password ─────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setPassOpen(v => !v)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-gray-600" />
            <span className="font-semibold text-gray-800">Ganti Password</span>
          </div>
          <span className="text-gray-400 text-xs">{passwordOpen ? '▲' : '▼'}</span>
        </button>
        {passwordOpen && (
          <div className="px-5 pb-5 border-t border-gray-100 pt-4">
            <ChangePasswordForm />
          </div>
        )}
      </div>

    </div>
  )
}
