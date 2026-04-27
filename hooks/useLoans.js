'use client'

// ============================================================
// hooks/useLoans.js
// Custom Hook untuk manajemen peminjaman buku
// ============================================================

import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import { getErrorMessage, calculateDueDate, getDaysOverdue, calculateFine } from '@/lib/utils'
import { LOAN_STATUS, FINE_SETTINGS } from '@/lib/constants'

// ============================================================
// Fetch peminjaman dengan filter
// ============================================================
export function useLoans() {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)

  const fetchLoans = useCallback(async ({
    page = 1,
    pageSize = 10,
    status = null,
    memberId = null,
    search = '',
    sortBy = 'created_at',
    sortOrder = 'desc',
  } = {}) => {
    setLoading(true)

    try {
      let query = supabase
        .from('loans')
        .select(`
          *,
          books(id, title, author, cover_url, rack_location),
          members(id, name, nim, email, phone)
        `, { count: 'exact' })

      if (status) query = query.eq('status', status)
      if (memberId) query = query.eq('member_id', memberId)

      if (search.trim()) {
        // Search berdasarkan nama anggota atau judul buku
        query = query.or(`books.title.ilike.%${search}%,members.name.ilike.%${search}%`)
      }

      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range((page - 1) * pageSize, page * pageSize - 1)

      const { data, error, count } = await query
      if (error) throw error

      setLoans(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      toast.error(`Gagal memuat data peminjaman: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }, [])

  return { loans, loading, totalCount, fetchLoans }
}

// ============================================================
// Operasi peminjaman
// ============================================================
export function useLoanMutations() {
  const [loading, setLoading] = useState(false)

  /**
   * Proses peminjaman buku baru
   */
  const createLoan = async ({ bookId, memberId, notes = '' }) => {
    setLoading(true)
    try {
      // Cek apakah buku tersedia
      const { data: book } = await supabase
        .from('books')
        .select('id, title, stock')
        .eq('id', bookId)
        .single()

      if (!book || book.stock <= 0) {
        throw new Error('Stok buku tidak tersedia')
      }

      // Cek apakah anggota sudah mencapai batas pinjam
      const { count: activeLoans } = await supabase
        .from('loans')
        .select('id', { count: 'exact' })
        .eq('member_id', memberId)
        .in('status', ['active', 'overdue'])

      if (activeLoans >= FINE_SETTINGS.MAX_ACTIVE_LOANS) {
        throw new Error(
          `Anggota telah mencapai batas maksimal ${FINE_SETTINGS.MAX_ACTIVE_LOANS} peminjaman aktif`
        )
      }

      // Cek apakah anggota punya denda belum dibayar
      const { data: unpaidFines } = await supabase
        .from('fines')
        .select('amount')
        .eq('member_id', memberId)
        .eq('status', 'unpaid')

      const totalUnpaid = unpaidFines?.reduce((sum, f) => sum + f.amount, 0) || 0
      if (totalUnpaid > 0) {
        throw new Error(
          `Anggota memiliki denda belum dibayar sebesar Rp ${totalUnpaid.toLocaleString('id-ID')}`
        )
      }

      const today = new Date()
      const dueDate = calculateDueDate(today, FINE_SETTINGS.MAX_LOAN_DAYS)

      const { data, error } = await supabase
        .from('loans')
        .insert([{
          book_id: bookId,
          member_id: memberId,
          loan_date: today.toISOString().split('T')[0],
          due_date: dueDate.toISOString().split('T')[0],
          status: LOAN_STATUS.ACTIVE,
          notes,
        }])
        .select(`*, books(title), members(name)`)
        .single()

      if (error) throw error

      toast.success(`Peminjaman "${data.books.title}" berhasil diproses!`)
      return { data, error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal memproses peminjaman: ${message}`)
      return { data: null, error: message }
    } finally {
      setLoading(false)
    }
  }

  /**
   * Proses pengembalian buku
   */
  const returnLoan = async (loanId, returnDate = new Date()) => {
    setLoading(true)
    try {
      const { data: loan } = await supabase
        .from('loans')
        .select('*, books(title)')
        .eq('id', loanId)
        .single()

      if (!loan) throw new Error('Data peminjaman tidak ditemukan')

      const returnDateStr = returnDate.toISOString().split('T')[0]
      const overdueDays = getDaysOverdue(loan.due_date)
      const fineAmount = calculateFine(loan.due_date)

      // Update status pinjam
      const { data, error } = await supabase
        .from('loans')
        .update({
          status: LOAN_STATUS.RETURNED,
          return_date: returnDateStr,
        })
        .eq('id', loanId)
        .select()
        .single()

      if (error) throw error

      // Buat denda jika terlambat
      if (fineAmount > 0) {
        await supabase.from('fines').insert([{
          loan_id: loanId,
          member_id: loan.member_id,
          amount: fineAmount,
          reason: `Keterlambatan pengembalian ${overdueDays} hari`,
          status: 'unpaid',
        }])

        toast.success(
          `Buku dikembalikan! Denda keterlambatan: Rp ${fineAmount.toLocaleString('id-ID')}`
        )
      } else {
        toast.success(`Buku "${loan.books.title}" berhasil dikembalikan!`)
      }

      return { data, fineAmount, error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal memproses pengembalian: ${message}`)
      return { data: null, fineAmount: 0, error: message }
    } finally {
      setLoading(false)
    }
  }

  /**
   * Tandai buku sebagai hilang
   */
  const markAsLost = async (loanId, penaltyAmount) => {
    setLoading(true)
    try {
      const { data: loan } = await supabase
        .from('loans')
        .select('*, books(title)')
        .eq('id', loanId)
        .single()

      if (!loan) throw new Error('Data peminjaman tidak ditemukan')

      await supabase
        .from('loans')
        .update({ status: LOAN_STATUS.LOST })
        .eq('id', loanId)

      await supabase.from('fines').insert([{
        loan_id: loanId,
        member_id: loan.member_id,
        amount: penaltyAmount,
        reason: `Buku hilang: "${loan.books.title}"`,
        status: 'unpaid',
      }])

      toast.success('Buku ditandai hilang, denda telah dibuat.')
      return { error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal: ${message}`)
      return { error: message }
    } finally {
      setLoading(false)
    }
  }

  return { loading, createLoan, returnLoan, markAsLost }
}
