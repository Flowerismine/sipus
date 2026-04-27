'use client'

import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import { getErrorMessage } from '@/lib/utils'

export function useMembers() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)

  const fetchMembers = useCallback(async ({
    page = 1, pageSize = 10,
    search = '', status = null,
    sortBy = 'created_at', sortOrder = 'desc',
  } = {}) => {
    setLoading(true)
    try {
      let query = supabase
        .from('members')
        .select('*', { count: 'exact' })

      if (search.trim()) {
        query = query.or(
          `name.ilike.%${search}%,nim.ilike.%${search}%,email.ilike.%${search}%`
        )
      }
      if (status) query = query.eq('status', status)

      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range((page - 1) * pageSize, page * pageSize - 1)

      const { data, error, count } = await query
      if (error) throw error
      setMembers(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      toast.error(`Gagal memuat anggota: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }, [])

  return { members, loading, totalCount, fetchMembers }
}

export function useMemberMutations() {
  const [loading, setLoading] = useState(false)

  const createMember = async (data) => {
    setLoading(true)
    try {
      const { data: member, error } = await supabase
        .from('members').insert([data]).select().single()
      if (error) throw error
      toast.success('Anggota berhasil ditambahkan!')
      return { data: member, error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { data: null, error: msg }
    } finally {
      setLoading(false)
    }
  }

  const updateMember = async (id, data) => {
    setLoading(true)
    try {
      const { data: member, error } = await supabase
        .from('members').update(data).eq('id', id).select().single()
      if (error) throw error
      toast.success('Data anggota diperbarui!')
      return { data: member, error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { data: null, error: msg }
    } finally {
      setLoading(false)
    }
  }

  const deleteMember = async (id) => {
    setLoading(true)
    try {
      const { error } = await supabase.from('members').delete().eq('id', id)
      if (error) throw error
      toast.success('Anggota berhasil dihapus.')
      return { error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { error: msg }
    } finally {
      setLoading(false)
    }
  }

  return { loading, createMember, updateMember, deleteMember }
}
