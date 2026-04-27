'use client'

// app/(dashboard)/admin/settings/_components/TabPerpustakaan.jsx
// Tab pengaturan informasi & jam operasional perpustakaan

import { useState } from 'react'
import { Save, Building2, Clock, Globe, Phone, Mail, MapPin, Image } from 'lucide-react'
import { updateSettings } from '@/lib/actions/settings'
import toast from 'react-hot-toast'

const DAYS = [
  { key: 'monday',    label: 'Senin'  },
  { key: 'tuesday',   label: 'Selasa' },
  { key: 'wednesday', label: 'Rabu'   },
  { key: 'thursday',  label: 'Kamis'  },
  { key: 'friday',    label: 'Jumat'  },
  { key: 'saturday',  label: 'Sabtu'  },
  { key: 'sunday',    label: 'Minggu' },
]

export default function TabPerpustakaan({ settings }) {
  const [form, setForm] = useState({
    library_name:        settings.library_name        ?? 'Perpustakaan SIPUS',
    library_address:     settings.library_address     ?? '',
    library_phone:       settings.library_phone       ?? '',
    library_email:       settings.library_email       ?? '',
    library_logo_url:    settings.library_logo_url    ?? '',
    library_website:     settings.library_website     ?? '',
    library_description: settings.library_description ?? '',
    // Jam operasional
    open_monday:    settings.open_monday    ?? 'true',
    open_tuesday:   settings.open_tuesday   ?? 'true',
    open_wednesday: settings.open_wednesday ?? 'true',
    open_thursday:  settings.open_thursday  ?? 'true',
    open_friday:    settings.open_friday    ?? 'true',
    open_saturday:  settings.open_saturday  ?? 'true',
    open_sunday:    settings.open_sunday    ?? 'false',
    open_time:            settings.open_time            ?? '08:00',
    close_time:           settings.close_time           ?? '17:00',
    saturday_open_time:   settings.saturday_open_time   ?? '09:00',
    saturday_close_time:  settings.saturday_close_time  ?? '14:00',
  })
  const [saving, setSaving] = useState(false)

  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
  const toggleDay = (key) =>
    set(`open_${key}`, form[`open_${key}`] === 'true' ? 'false' : 'true')

  const handleSave = async () => {
    setSaving(true)
    const res = await updateSettings(form)
    setSaving(false)
    if (res.success) toast.success('Pengaturan perpustakaan disimpan!')
    else toast.error(res.error ?? 'Gagal menyimpan')
  }

  return (
    <div className="space-y-6">

      {/* Informasi Perpustakaan */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <Building2 size={18} className="text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Informasi Perpustakaan</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="label">Nama Perpustakaan <span className="text-red-500">*</span></label>
            <input
              className="input"
              value={form.library_name}
              onChange={e => set('library_name', e.target.value)}
              placeholder="Perpustakaan SIPUS"
            />
          </div>

          <div className="md:col-span-2">
            <label className="label">
              <MapPin size={13} className="inline mr-1" />Alamat
            </label>
            <textarea
              className="input min-h-[80px] resize-y"
              value={form.library_address}
              onChange={e => set('library_address', e.target.value)}
              placeholder="Jl. Pendidikan No. 1, Kota..."
            />
          </div>

          <div>
            <label className="label">
              <Phone size={13} className="inline mr-1" />Telepon
            </label>
            <input
              className="input"
              value={form.library_phone}
              onChange={e => set('library_phone', e.target.value)}
              placeholder="(021) 1234-5678"
            />
          </div>

          <div>
            <label className="label">
              <Mail size={13} className="inline mr-1" />Email
            </label>
            <input
              type="email"
              className="input"
              value={form.library_email}
              onChange={e => set('library_email', e.target.value)}
              placeholder="perpustakaan@sipus.ac.id"
            />
          </div>

          <div className="md:col-span-2">
            <label className="label">
              <Globe size={13} className="inline mr-1" />Website
            </label>
            <input
              type="url"
              className="input"
              value={form.library_website}
              onChange={e => set('library_website', e.target.value)}
              placeholder="https://perpustakaan.ac.id"
            />
          </div>

          <div className="md:col-span-2">
            <label className="label">
              <Image size={13} className="inline mr-1" />URL Logo
            </label>
            <input
              type="url"
              className="input"
              value={form.library_logo_url}
              onChange={e => set('library_logo_url', e.target.value)}
              placeholder="https://cdn.example.com/logo.png"
            />
            {form.library_logo_url && (
              <div className="mt-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.library_logo_url}
                  alt="Logo preview"
                  className="h-12 w-12 object-contain rounded border"
                  onError={e => { e.currentTarget.style.display = 'none' }}
                />
                <p className="text-xs text-gray-400">Preview logo</p>
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="label">Deskripsi Singkat</label>
            <textarea
              className="input min-h-[80px] resize-y"
              value={form.library_description}
              onChange={e => set('library_description', e.target.value)}
              placeholder="Perpustakaan digital modern untuk mendukung..."
            />
          </div>
        </div>
      </section>

      {/* Jam Operasional */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <Clock size={18} className="text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Jam Operasional</h2>
        </div>

        {/* Jam umum (Senin–Jumat) */}
        <div className="grid grid-cols-2 gap-4 max-w-xs">
          <div>
            <label className="label">Jam Buka</label>
            <input
              type="time"
              className="input"
              value={form.open_time}
              onChange={e => set('open_time', e.target.value)}
            />
          </div>
          <div>
            <label className="label">Jam Tutup</label>
            <input
              type="time"
              className="input"
              value={form.close_time}
              onChange={e => set('close_time', e.target.value)}
            />
          </div>
        </div>

        {/* Hari buka */}
        <div>
          <p className="label mb-2">Hari Buka</p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map(({ key, label }) => {
              const isOpen = form[`open_${key}`] === 'true'
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleDay(key)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    isOpen
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Jam khusus Sabtu */}
        {form.open_saturday === 'true' && (
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700">Jam Khusus Sabtu</p>
            <div className="grid grid-cols-2 gap-4 max-w-xs">
              <div>
                <label className="label">Jam Buka</label>
                <input
                  type="time"
                  className="input"
                  value={form.saturday_open_time}
                  onChange={e => set('saturday_open_time', e.target.value)}
                />
              </div>
              <div>
                <label className="label">Jam Tutup</label>
                <input
                  type="time"
                  className="input"
                  value={form.saturday_close_time}
                  onChange={e => set('saturday_close_time', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Save */}
      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save size={15} />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </div>
    </div>
  )
}
