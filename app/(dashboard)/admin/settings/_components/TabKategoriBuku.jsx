'use client'

// app/(dashboard)/admin/settings/_components/TabKategoriBuku.jsx
// Tab CRUD kategori buku dengan form inline

import { useState, useTransition } from 'react'
import {
  Tag, Plus, Pencil, Trash2, Check, X, Search, AlertTriangle,
} from 'lucide-react'
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/lib/actions/settings'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function TabKategoriBuku({ initialCategories }) {
  const [categories, setCategories]   = useState(initialCategories)
  const [search, setSearch]           = useState('')
  const [editingId, setEditingId]     = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isPending, startTransition]  = useTransition()

  const filtered = categories.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description ?? '').toLowerCase().includes(search.toLowerCase())
  )

  // ── Tambah ──────────────────────────────────────────────────
  const handleCreate = async (data) => {
    const res = await createCategory(data)
    if (!res.success) { toast.error(res.error); return false }
    toast.success(`Kategori "${data.name}" ditambahkan`)
    // Tambah ke list lokal (optimistic)
    setCategories(prev => [
      ...prev,
      { id: crypto.randomUUID(), ...data, created_at: new Date().toISOString() }
    ].sort((a, b) => a.name.localeCompare(b.name, 'id')))
    setShowAddForm(false)
    return true
  }

  // ── Edit ─────────────────────────────────────────────────────
  const handleUpdate = async (id, data) => {
    const res = await updateCategory(id, data)
    if (!res.success) { toast.error(res.error); return false }
    toast.success('Kategori diperbarui')
    setCategories(prev =>
      prev.map(c => c.id === id ? { ...c, ...data } : c)
        .sort((a, b) => a.name.localeCompare(b.name, 'id'))
    )
    setEditingId(null)
    return true
  }

  // ── Hapus ────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    const res = await deleteCategory(id)
    if (!res.success) { toast.error(res.error); return }
    toast.success('Kategori dihapus')
    setCategories(prev => prev.filter(c => c.id !== id))
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6">
      <section className="card p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <Tag size={18} className="text-primary-600" />
            <h2 className="text-base font-semibold text-gray-900">
              Kategori Buku
              <span className="ml-2 text-xs font-normal text-gray-400">
                ({categories.length} kategori)
              </span>
            </h2>
          </div>
          <button
            onClick={() => { setShowAddForm(s => !s); setEditingId(null) }}
            className="btn-primary text-sm flex items-center gap-1.5"
          >
            {showAddForm ? <X size={14} /> : <Plus size={14} />}
            {showAddForm ? 'Batal' : 'Tambah Kategori'}
          </button>
        </div>

        {/* Form Tambah */}
        {showAddForm && (
          <InlineForm
            onSave={handleCreate}
            onCancel={() => setShowAddForm(false)}
            placeholder="Nama kategori baru..."
          />
        )}

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9 text-sm"
            placeholder="Cari kategori..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Tabel */}
        {filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <Tag size={32} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">
              {search ? `Tidak ada kategori yang cocok dengan "${search}"` : 'Belum ada kategori. Tambahkan kategori pertama.'}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nama Kategori</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Deskripsi</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Dibuat</th>
                  <th className="px-4 py-3 w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(cat => (
                  editingId === cat.id
                    ? (
                      <tr key={cat.id} className="bg-primary-50">
                        <td colSpan={4} className="px-4 py-3">
                          <InlineForm
                            initial={{ name: cat.name, description: cat.description ?? '' }}
                            onSave={data => handleUpdate(cat.id, data)}
                            onCancel={() => setEditingId(null)}
                          />
                        </td>
                      </tr>
                    )
                    : (
                      <tr key={cat.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="h-6 w-6 rounded-md bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">
                              {cat.name[0]}
                            </span>
                            <span className="font-medium text-gray-800">{cat.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                          {cat.description || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs hidden sm:table-cell">
                          {formatDate(cat.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => { setEditingId(cat.id); setShowAddForm(false) }}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Edit"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(cat)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle size={18} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">Hapus Kategori</h3>
                <p className="text-xs text-gray-500">Pastikan tidak ada buku pada kategori ini</p>
              </div>
            </div>
            <p className="text-sm text-gray-700">
              Hapus kategori <strong>"{deleteTarget.name}"</strong>? Buku yang menggunakan kategori ini akan dikosongkan kategorinya.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Batal</button>
              <button
                onClick={() => handleDelete(deleteTarget.id)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── InlineForm ────────────────────────────────────────────────
function InlineForm({ initial = { name: '', description: '' }, onSave, onCancel, placeholder }) {
  const [form, setForm]   = useState(initial)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nama kategori wajib diisi'); return }
    setSaving(true)
    await onSave({ name: form.name.trim(), description: form.description.trim() })
    setSaving(false)
  }

  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <input
        className="input flex-1"
        placeholder={placeholder ?? 'Nama kategori'}
        value={form.name}
        onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onCancel() }}
        autoFocus
      />
      <input
        className="input flex-1"
        placeholder="Deskripsi (opsional)"
        value={form.description}
        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onCancel() }}
      />
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
        >
          <Check size={13} /> {saving ? '...' : 'Simpan'}
        </button>
        <button
          onClick={onCancel}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
