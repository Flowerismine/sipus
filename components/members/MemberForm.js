'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MEMBER_STATUS } from '@/lib/constants'

const memberSchema = z.object({
  name:         z.string().min(2, 'Nama minimal 2 karakter').max(200),
  nim:          z.string().max(50).optional().or(z.literal('')),
  email:        z.string().email('Format email tidak valid').max(200),
  phone:        z.string().max(20).optional().or(z.literal('')),
  address:      z.string().max(500).optional().or(z.literal('')),
  status:       z.enum(['active', 'inactive', 'suspended', 'expired']),
  member_since: z.string().min(1, 'Tanggal keanggotaan wajib diisi'),
})

export default function MemberForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: '', nim: '', email: '', phone: '', address: '',
      status: 'active',
      member_since: new Date().toISOString().split('T')[0],
      ...defaultValues,
    },
  })

  useEffect(() => {
    if (defaultValues) reset({ ...defaultValues })
  }, [defaultValues, reset])

  const Field = ({ name, label, required, children }) => (
    <div>
      <label className="label" htmlFor={name}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {errors[name] && <p className="error-text">{errors[name].message}</p>}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Nama & NIM */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field name="name" label="Nama Lengkap" required>
          <input id="name" className={`input ${errors.name ? 'input-error' : ''}`}
            placeholder="Masukkan nama lengkap" {...register('name')} />
        </Field>
        <Field name="nim" label="NIM / ID Anggota">
          <input id="nim" className="input"
            placeholder="2024010001" {...register('nim')} />
        </Field>
      </div>

      {/* Email & Telepon */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field name="email" label="Email" required>
          <input id="email" type="email" className={`input ${errors.email ? 'input-error' : ''}`}
            placeholder="nama@email.com" {...register('email')} />
        </Field>
        <Field name="phone" label="No. Telepon">
          <input id="phone" className="input"
            placeholder="08xxxxxxxxxx" {...register('phone')} />
        </Field>
      </div>

      {/* Alamat */}
      <Field name="address" label="Alamat">
        <textarea id="address" rows={2} className="input resize-none"
          placeholder="Alamat lengkap" {...register('address')} />
      </Field>

      {/* Status & Tanggal Bergabung */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field name="status" label="Status Keanggotaan" required>
          <select id="status" className="input" {...register('status')}>
            {Object.entries(MEMBER_STATUS).map(([key, val]) => (
              <option key={val} value={val}>
                {{ active: 'Aktif', inactive: 'Tidak Aktif', suspended: 'Ditangguhkan', expired: 'Kedaluwarsa' }[val]}
              </option>
            ))}
          </select>
        </Field>
        <Field name="member_since" label="Tanggal Bergabung" required>
          <input id="member_since" type="date"
            className={`input ${errors.member_since ? 'input-error' : ''}`}
            {...register('member_since')} />
        </Field>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={() => reset()}>Reset</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Menyimpan...' : defaultValues ? 'Simpan Perubahan' : 'Tambah Anggota'}
        </button>
      </div>
    </form>
  )
}
