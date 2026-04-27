'use client'

import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import { getErrorMessage } from '@/lib/utils'
import { RESERVATION_STATUS, FINE_SETTINGS } from '@/lib/constants'

export function useReservations() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)

  const fetchReservations = useCallback(async ({
    page = 1, pageSize = 10,
    status = null, memberId = null,
    sortBy = 'created_at', sortOrder = 'desc',
  } = {}) => {
    setLoading(true)
    try {
      let query = supabase
        .from('reservations')
        .select(`
          *,
          books(id, title, author, cover_url, stock),
          members(id, name, nim, email)
        `, { count: 'exact' })

      if (status) query = query.eq('status', status)
      if (memberId) query = query.eq('member_id', memberId)

      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range((page - 1) * pageSize, page * pageSize - 1)

      const { data, error, count } = await query
      if (error) throw error
      setReservations(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      toast.error(`Gagal memuat reservasi: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }, [])

  return { reservations, loading, totalCount, fetchReservations }
}

export function useReservationMutations() {
  const [loading, setLoading] = useState(false)

  const createReservation = async (bookId, memberId) => {
    setLoading(true)
    try {
      // Validasi: cek apakah sudah ada reservasi aktif untuk buku ini
      const { count } = await supabase
        .from('reservations')
        .select('id', { count: 'exact' })
        .eq('book_id', bookId)
        .eq('member_id', memberId)
        .in('status', ['pending', 'ready'])

      if (count > 0) throw new Error('Anda sudah memiliki reservasi aktif untuk buku ini')

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + FINE_SETTINGS.RESERVATION_EXPIRE_DAYS)

      const { data, error } = await supabase
        .from('reservations')
        .insert([{
          book_id: bookId,
          member_id: memberId,
          status: RESERVATION_STATUS.PENDING,
          expires_at: expiresAt.toISOString(),
        }])
        .select('*, books(title)')
        .single()

      if (error) throw error
      toast.success(`Reservasi "${data.books.title}" berhasil! Anda antrian ke-${data.queue_number}`)
      return { data, error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal reservasi: ${msg}`)
      return { data: null, error: msg }
    } finally {
      setLoading(false)
    }
  }

  const cancelReservation = async (reservationId) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('reservations')
        .update({ status: RESERVATION_STATUS.CANCELLED })
        .eq('id', reservationId)
        .in('status', ['pending', 'ready'])

      if (error) throw error
      toast.success('Reservasi berhasil dibatalkan.')
      return { error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { error: msg }
    } finally {
      setLoading(false)
    }
  }

  const markAsReady = async (reservationId) => {
    setLoading(true)
    try {
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + FINE_SETTINGS.RESERVATION_EXPIRE_DAYS)

      const { error } = await supabase
        .from('reservations')
        .update({
          status: RESERVATION_STATUS.READY,
          expires_at: expiresAt.toISOString(),
        })
        .eq('id', reservationId)

      if (error) throw error
      toast.success('Reservasi ditandai siap diambil!')
      return { error: null }
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(`Gagal: ${msg}`)
      return { error: msg }
    } finally {
      setLoading(false)
    }
  }

  return { loading, createReservation, cancelReservation, markAsReady }
}
