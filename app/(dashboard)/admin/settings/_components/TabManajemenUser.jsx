'use client'

// app/(dashboard)/admin/settings/_components/TabManajemenUser.jsx
// Tab manajemen user sistem (admin & librarian)

import { useState, useTransition, useCallback } from 'react'
import {
  Users, Plus, Trash2, KeyRound, X, Eye, EyeOff,
  ShieldCheck, BookUser, Mail, Clock, CheckCircle2, AlertCircle,
} from 'lucide-react'
import {
  getSystemUsers,
  createLibrarian,
  deleteSystemUser,
  resetUserPassword,
} from '@/lib/actions/settings'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

const ROLE_BADGE = {
  admin:     { label: 'Administrator', color: 'bg-purple-100 text-purple-700', Icon: ShieldCheck },
  librarian: { label: 'Pustakawan',    color: 'bg-blue-100 text-blue-700',     Icon: BookUser   },
}

export default function TabManajemenUser({ currentUserId }) {
  const [users, setUsers]           = useState(null) // null = belum di-load
  const [loading, startLoad]        = useTransition()
  const [showForm, setShowForm]     = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Load user sekali klik (lazy — data auth sensitive)
  const loadUsers = useCallback(() => {
    startLoad(async () => {
      const res = await getSystemUsers()
      if (res.error) toast.error(res.error)
      else setUsers(res.data)
    })
  }, [])

  return (
    <div className="space-y-6">

      {/* Header + aksi */}
      <section className="card p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-primary-600" />
            <h2 className="text-base font-semibold text-gray-900">User Sistem</h2>
          </div>
          <div className="flex gap-2">
            {users === null && (
              <button
                onClick={loadUsers}
                disabled={loading}
                className="btn-secondary text-sm"
              >
                {loading ? 'Memuat...' : 'Tampilkan User'}
              </button>
            )}
            <button
              onClick={() => setShowForm(true)}
              className="btn-primary text-sm flex items-center gap-1.5"
            >
              <Plus size={14} /> Tambah Pustakawan
            </button>
          </div>
        </div>

        {/* State: belum dimuat */}
        {users === null && !loading && (
          <div className="text-center py-8 text-gray-400">
            <Users size={32} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Klik "Tampilkan User" untuk memuat daftar user sistem</p>
            <p className="text-xs mt-1 text-gray-300">Data ini hanya dapat dilihat oleh administrator</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-10 gap-3 text-gray-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
            <span className="text-sm">Memuat data user...</span>
          </div>
        )}

        {/* Daftar user */}
        {users !== null && !loading && (
          <div className="space-y-3">
            {users.length === 0 && (
              <p className="text-center text-sm text-gray-400 py-6">Tidak ada user sistem ditemukan</p>
            )}
            {users.map(u => (
              <UserRow
                key={u.id}
                user={u}
                isCurrentUser={u.id === currentUserId}
                onDelete={() => setDeleteTarget(u)}
                onReset={() => handleReset(u.email)}
              />
            ))}
          </div>
        )}

        {/* Refresh setelah ada data */}
        {users !== null && (
          <div className="pt-2 border-t">
            <button onClick={loadUsers} disabled={loading} className="text-xs text-gray-400 hover:text-primary-600 transition-colors">
              ↻ Muat ulang
            </button>
          </div>
        )}
      </section>

      {/* Modal Tambah Pustakawan */}
      {showForm && (
        <AddLibrarianModal
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false)
            loadUsers()
          }}
        />
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <DeleteConfirmModal
          user={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={() => {
            setDeleteTarget(null)
            loadUsers()
          }}
        />
      )}
    </div>
  )
}

async function handleReset(email) {
  const res = await resetUserPassword(email)
  if (res.success) toast.success(`Email reset password dikirim ke ${email}`)
  else toast.error(res.error ?? 'Gagal mengirim email reset')
}

// ── UserRow ───────────────────────────────────────────────────
function UserRow({ user, isCurrentUser, onDelete, onReset }) {
  const badge = ROLE_BADGE[user.role] ?? ROLE_BADGE.librarian
  const Icon  = badge.Icon

  return (
    <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-gray-100 hover:border-gray-200 bg-white transition-colors">
      <div className="flex items-start gap-3 min-w-0">
        {/* Avatar initial */}
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
          {(user.name || user.email || '?')[0].toUpperCase()}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-900 truncate">
              {user.name || '(Tanpa nama)'}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
              <Icon size={10} /> {badge.label}
            </span>
            {isCurrentUser && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 font-medium">
                Anda
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <Mail size={11} className="text-gray-400" />
            <span className="text-xs text-gray-500 truncate">{user.email}</span>
            {user.email_confirmed
              ? <CheckCircle2 size={11} className="text-green-400 ml-1" />
              : <AlertCircle size={11} className="text-yellow-400 ml-1" />
            }
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <Clock size={11} className="text-gray-300" />
            <span className="text-xs text-gray-400">
              Dibuat {formatDate(user.created_at)}
              {user.last_sign_in_at && ` · Login terakhir ${formatDate(user.last_sign_in_at)}`}
            </span>
          </div>
        </div>
      </div>

      {/* Aksi */}
      {!isCurrentUser && (
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={onReset}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            title="Reset password"
          >
            <KeyRound size={14} />
          </button>
          {user.role !== 'admin' && (
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Hapus user"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── AddLibrarianModal ─────────────────────────────────────────
function AddLibrarianModal({ onClose, onSuccess }) {
  const [form, setForm]     = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.name.trim())   e.name = 'Nama wajib diisi'
    if (!form.email.trim())  e.email = 'Email wajib diisi'
    if (form.password.length < 6) e.password = 'Password minimal 6 karakter'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)
    const res = await createLibrarian(form)
    setSaving(false)
    if (res.success) {
      toast.success(`Pustakawan ${form.name} berhasil ditambahkan`)
      onSuccess()
    } else {
      toast.error(res.error ?? 'Gagal membuat akun')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900">Tambah Pustakawan Baru</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label">Nama Lengkap</label>
            <input
              className={`input ${errors.name ? 'border-red-400' : ''}`}
              placeholder="Budi Santoso"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className={`input ${errors.email ? 'border-red-400' : ''}`}
              placeholder="pustakawan@sipus.ac.id"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="label">Password Awal</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                className={`input pr-10 ${errors.password ? 'border-red-400' : ''}`}
                placeholder="Minimal 6 karakter"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>
        </div>

        <div className="bg-blue-50 rounded-lg p-3">
          <p className="text-xs text-blue-700">
            Akun akan langsung aktif. Sarankan pustakawan untuk mengganti password setelah login pertama.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-secondary">Batal</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2">
            <Plus size={14} />
            {saving ? 'Membuat...' : 'Buat Akun'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── DeleteConfirmModal ────────────────────────────────────────
function DeleteConfirmModal({ user, onClose, onSuccess }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    const res = await deleteSystemUser(user.id)
    setDeleting(false)
    if (res.success) {
      toast.success(`Akun ${user.email} dihapus`)
      onSuccess()
    } else {
      toast.error(res.error ?? 'Gagal menghapus')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
            <Trash2 size={18} className="text-red-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">Hapus User</h3>
            <p className="text-xs text-gray-500">Tindakan ini tidak dapat dibatalkan</p>
          </div>
        </div>

        <p className="text-sm text-gray-700">
          Anda akan menghapus akun <strong>{user.name || user.email}</strong>{' '}
          ({ROLE_BADGE[user.role]?.label ?? user.role}).
        </p>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-secondary">Batal</button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {deleting ? 'Menghapus...' : 'Hapus Akun'}
          </button>
        </div>
      </div>
    </div>
  )
}
