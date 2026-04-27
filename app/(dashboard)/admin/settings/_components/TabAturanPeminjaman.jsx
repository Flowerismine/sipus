'use client'

// app/(dashboard)/admin/settings/_components/TabAturanPeminjaman.jsx
// Tab pengaturan aturan & tarif peminjaman buku

import { useState } from 'react'
import { Save, BookOpen, AlertTriangle, CalendarClock, Info } from 'lucide-react'
import { updateSettings } from '@/lib/actions/settings'
import toast from 'react-hot-toast'

function formatRp(val) {
  if (!val && val !== 0) return ''
  return Number(val).toLocaleString('id-ID')
}

function parseRp(str) {
  return str.replace(/\./g, '').replace(/[^\d]/g, '')
}

export default function TabAturanPeminjaman({ settings }) {
  const [form, setForm] = useState({
    loan_duration_days:       settings.loan_duration_days       ?? '7',
    max_books_per_member:     settings.max_books_per_member     ?? '3',
    fine_per_day:             settings.fine_per_day             ?? '1000',
    max_fine_amount:          settings.max_fine_amount          ?? '50000',
    reservation_expire_days:  settings.reservation_expire_days  ?? '3',
    auto_suspend_on_max_fine: settings.auto_suspend_on_max_fine ?? 'true',
  })
  const [saving, setSaving] = useState(false)

  const setField = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const handleSave = async () => {
    // Validasi
    if (Number(form.loan_duration_days) < 1)
      return toast.error('Durasi pinjam minimal 1 hari')
    if (Number(form.max_books_per_member) < 1)
      return toast.error('Maksimal buku minimal 1')
    if (Number(form.fine_per_day) < 0)
      return toast.error('Denda tidak boleh negatif')

    setSaving(true)
    const res = await updateSettings(form)
    setSaving(false)
    if (res.success) toast.success('Aturan peminjaman disimpan!')
    else toast.error(res.error ?? 'Gagal menyimpan')
  }

  return (
    <div className="space-y-6">

      {/* Durasi & Batas */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <BookOpen size={18} className="text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Batas Peminjaman</h2>
        </div>

        <SettingRow
          label="Durasi Pinjam Default"
          desc="Jumlah hari maksimal per transaksi peminjaman"
          badge="hari"
        >
          <input
            type="number"
            min={1} max={60}
            className="input w-28 text-center"
            value={form.loan_duration_days}
            onChange={e => setField('loan_duration_days', e.target.value)}
          />
        </SettingRow>

        <SettingRow
          label="Maksimal Buku per Anggota"
          desc="Jumlah buku yang boleh dipinjam secara bersamaan"
          badge="buku"
        >
          <input
            type="number"
            min={1} max={20}
            className="input w-28 text-center"
            value={form.max_books_per_member}
            onChange={e => setField('max_books_per_member', e.target.value)}
          />
        </SettingRow>
      </section>

      {/* Denda */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <AlertTriangle size={18} className="text-orange-500" />
          <h2 className="text-base font-semibold text-gray-900">Tarif Denda</h2>
        </div>

        <SettingRow
          label="Denda per Hari"
          desc="Biaya keterlambatan pengembalian per hari kalender"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 font-medium">Rp</span>
            <input
              type="text"
              className="input w-36 text-right"
              value={formatRp(form.fine_per_day)}
              onChange={e => setField('fine_per_day', parseRp(e.target.value))}
              placeholder="1.000"
            />
          </div>
        </SettingRow>

        <SettingRow
          label="Maksimal Denda"
          desc="Batas atas total denda yang bisa ditagihkan per anggota"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 font-medium">Rp</span>
            <input
              type="text"
              className="input w-36 text-right"
              value={formatRp(form.max_fine_amount)}
              onChange={e => setField('max_fine_amount', parseRp(e.target.value))}
              placeholder="50.000"
            />
          </div>
        </SettingRow>

        {/* Preview kalkulasi */}
        {form.fine_per_day && form.max_fine_amount && (
          <div className="bg-orange-50 rounded-lg p-3 flex items-start gap-2">
            <Info size={14} className="text-orange-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-orange-700">
              Dengan tarif <strong>Rp {formatRp(form.fine_per_day)}/hari</strong>, denda mencapai
              maksimum setelah <strong>
                {Math.ceil(Number(form.max_fine_amount) / Number(form.fine_per_day))} hari
              </strong> terlambat.
            </p>
          </div>
        )}

        <SettingRow
          label="Suspend Otomatis"
          desc="Tangguhkan anggota secara otomatis jika denda mencapai batas maksimum"
        >
          <button
            type="button"
            onClick={() =>
              setField(
                'auto_suspend_on_max_fine',
                form.auto_suspend_on_max_fine === 'true' ? 'false' : 'true'
              )
            }
            className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors ${
              form.auto_suspend_on_max_fine === 'true' ? 'bg-primary-600' : 'bg-gray-200'
            }`}
            role="switch"
            aria-checked={form.auto_suspend_on_max_fine === 'true'}
          >
            <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
              form.auto_suspend_on_max_fine === 'true' ? 'translate-x-4' : 'translate-x-0.5'
            }`} />
          </button>
        </SettingRow>
      </section>

      {/* Reservasi */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <CalendarClock size={18} className="text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Reservasi</h2>
        </div>

        <SettingRow
          label="Durasi Reservasi"
          desc="Berapa hari anggota punya waktu mengambil buku setelah reservasi siap"
          badge="hari"
        >
          <input
            type="number"
            min={1} max={14}
            className="input w-28 text-center"
            value={form.reservation_expire_days}
            onChange={e => setField('reservation_expire_days', e.target.value)}
          />
        </SettingRow>
      </section>

      {/* Save */}
      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save size={15} />
          {saving ? 'Menyimpan...' : 'Simpan Aturan'}
        </button>
      </div>
    </div>
  )
}

// ── Helper ────────────────────────────────────────────────────
function SettingRow({ label, desc, badge, children }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800">{label}</p>
        {desc && <p className="text-xs text-gray-400 mt-0.5">{desc}</p>}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {children}
        {badge && <span className="text-xs text-gray-400">{badge}</span>}
      </div>
    </div>
  )
}
