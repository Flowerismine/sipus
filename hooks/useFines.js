'use client'

import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import { getErrorMessage } from '@/lib/utils'

// ── Fines Hook ───────────────────────────────────────────────

export function useFines() {
  const [fines, setFines] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)

  const fetchFines = useCallback(async ({
    page = 1, pageSize = 10,
    status = null, memberId = null,
    sortBy = 'created_at', sortOrder = 'desc',
  } = {}) => {
    setLoading(true)
    try {
      let query = supabase
        .from('fines')
        .select(`
          *,
          members(id, name, nim, email),
          loans(id, loan_date, due_date, return_date, books(title, author))
        `, { count: 'exact' })

      if (status) query = query.eq('status', status)
      if (memberId) query = query.eq('member_id', memberId)

      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range((page - 1) * pageSize, page * pageSize - 1)

      const { data, error, count } = await query
      if (error) throw error
      setFines(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      toast.error(`Gagal memuat denda: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }, [])

  return { fines, loading, totalCount, fetchFines }
}

export function useFineMutations() {
  const [loading, setLoading] = useState(false)

  const payFine = async (fineId) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('fines')
        .update({ status: 'paid', paid_at: new Date().toISOString() })
        .eq('id', fineId)
        .select()
        .single()
      if (error) throw error

      // Cek apakah anggota bisa di-unsuspend
      const { count: unpaid } = await supabase
        .from('fines')
        .select('id', { count: 'exact' })
        .eq('member_id', data.member_id)
        .eq('status', 'unpaid')

      if (unpaid === 0) {
        await supabase
          .from('members')
          .update({ status: 'active' })
          .eq('id', data.member_id)
          .eq('status', 'suspended')
      }

      toast.success('Pembayaran denda berhasil dicatat!')
      return { data, error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { data: null, error: msg }
    } finally {
      setLoading(false)
    }
  }

  const waiveFine = async (fineId, note = '') => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data, error } = await supabase
        .from('fines')
        .update({
          status: 'waived',
          waived_by: user.id,
          waived_at: new Date().toISOString(),
          waived_note: note,
        })
        .eq('id', fineId)
        .select()
        .single()
      if (error) throw error
      toast.success('Denda berhasil dibebaskan.')
      return { data, error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { data: null, error: msg }
    } finally {
      setLoading(false)
    }
  }

  return { loading, payFine, waiveFine }
}
