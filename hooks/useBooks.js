'use client'

// ============================================================
// hooks/useBooks.js
// Custom Hook untuk operasi CRUD buku
// ============================================================

import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import { getErrorMessage } from '@/lib/utils'

// ============================================================
// Fetch semua buku dengan filter dan pagination
// ============================================================
export function useBooks() {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [totalCount, setTotalCount] = useState(0)

  const fetchBooks = useCallback(async ({
    page = 1,
    pageSize = 10,
    search = '',
    categoryId = null,
    availableOnly = false,
    sortBy = 'created_at',
    sortOrder = 'desc',
  } = {}) => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('books')
        .select('*, book_categories(id, name)', { count: 'exact' })

      // Filter pencarian (judul, penulis, ISBN)
      if (search.trim()) {
        query = query.or(
          `title.ilike.%${search}%,author.ilike.%${search}%,isbn.ilike.%${search}%`
        )
      }

      // Filter kategori
      if (categoryId) {
        query = query.eq('category_id', categoryId)
      }

      // Filter stok tersedia
      if (availableOnly) {
        query = query.gt('stock', 0)
      }

      // Sorting
      query = query.order(sortBy, { ascending: sortOrder === 'asc' })

      // Pagination
      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      query = query.range(from, to)

      const { data, error: fetchError, count } = await query

      if (fetchError) throw fetchError

      setBooks(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      const message = getErrorMessage(err)
      setError(message)
      toast.error(`Gagal memuat data buku: ${message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  return { books, loading, error, totalCount, fetchBooks }
}

// ============================================================
// Fetch satu buku berdasarkan ID
// ============================================================
export function useBook(bookId) {
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchBook = useCallback(async (id) => {
    const targetId = id || bookId
    if (!targetId) return

    setLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('books')
        .select('*, book_categories(id, name)')
        .eq('id', targetId)
        .single()

      if (fetchError) throw fetchError
      setBook(data)
    } catch (err) {
      const message = getErrorMessage(err)
      setError(message)
      toast.error(`Gagal memuat data buku: ${message}`)
    } finally {
      setLoading(false)
    }
  }, [bookId])

  return { book, loading, error, fetchBook }
}

// ============================================================
// Operasi CRUD buku
// ============================================================
export function useBookMutations() {
  const [loading, setLoading] = useState(false)

  const createBook = async (bookData) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('books')
        .insert([{
          ...bookData,
          stock: bookData.total_stock,  // Stok awal = total stok
        }])
        .select()
        .single()

      if (error) throw error
      toast.success('Buku berhasil ditambahkan!')
      return { data, error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal menambahkan buku: ${message}`)
      return { data: null, error: message }
    } finally {
      setLoading(false)
    }
  }

  const updateBook = async (bookId, bookData) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('books')
        .update(bookData)
        .eq('id', bookId)
        .select()
        .single()

      if (error) throw error
      toast.success('Data buku berhasil diperbarui!')
      return { data, error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal memperbarui buku: ${message}`)
      return { data: null, error: message }
    } finally {
      setLoading(false)
    }
  }

  const deleteBook = async (bookId) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('books')
        .delete()
        .eq('id', bookId)

      if (error) throw error
      toast.success('Buku berhasil dihapus!')
      return { error: null }
    } catch (err) {
      const message = getErrorMessage(err)
      toast.error(`Gagal menghapus buku: ${message}`)
      return { error: message }
    } finally {
      setLoading(false)
    }
  }

  return { loading, createBook, updateBook, deleteBook }
}
