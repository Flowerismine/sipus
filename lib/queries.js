// lib/queries.js
// Fungsi query server-side (digunakan di Server Components & Route Handlers)
// Semua fungsi di sini menggunakan createSupabaseServerClient()

import { createSupabaseServerClient } from './supabase-server'

// ── Books ────────────────────────────────────────────────────

export async function getBooks({ page = 1, pageSize = 10, search = '', categoryId = null, availableOnly = false } = {}) {
  const supabase = createSupabaseServerClient()
  let query = supabase
    .from('books')
    .select('*, book_categories(id, name)', { count: 'exact' })

  if (search)        query = query.or(`title.ilike.%${search}%,author.ilike.%${search}%,isbn.ilike.%${search}%`)
  if (categoryId)    query = query.eq('category_id', categoryId)
  if (availableOnly) query = query.gt('stock', 0)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error
  return { data: data ?? [], count: count ?? 0, totalPages: Math.ceil((count ?? 0) / pageSize) }
}

export async function getBookById(id) {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('books')
    .select('*, book_categories(id, name)')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

// ── Members ──────────────────────────────────────────────────

export async function getMembers({ page = 1, pageSize = 10, search = '', status = null } = {}) {
  const supabase = createSupabaseServerClient()
  let query = supabase.from('members').select('*', { count: 'exact' })

  if (search) query = query.or(`name.ilike.%${search}%,nim.ilike.%${search}%,email.ilike.%${search}%`)
  if (status) query = query.eq('status', status)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error
  return { data: data ?? [], count: count ?? 0 }
}

export async function getMemberById(id) {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase.from('members').select('*').eq('id', id).single()
  if (error) throw error
  return data
}

// ── Loans ────────────────────────────────────────────────────

export async function getLoans({ page = 1, pageSize = 10, status = null, memberId = null } = {}) {
  const supabase = createSupabaseServerClient()
  let query = supabase
    .from('loans')
    .select(`*, books(id, title, author, cover_url), members(id, name, nim, email)`, { count: 'exact' })

  if (status)   query = query.eq('status', status)
  if (memberId) query = query.eq('member_id', memberId)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error
  return { data: data ?? [], count: count ?? 0 }
}

export async function getActiveLoansByMember(memberId) {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('loans')
    .select('*, books(title, author, cover_url)')
    .eq('member_id', memberId)
    .in('status', ['active', 'overdue'])
    .order('due_date', { ascending: true })
  if (error) throw error
  return data ?? []
}

// ── Fines ────────────────────────────────────────────────────

export async function getFines({ page = 1, pageSize = 10, status = null, memberId = null } = {}) {
  const supabase = createSupabaseServerClient()
  let query = supabase
    .from('fines')
    .select(`*, members(id, name, nim), loans(id, loan_date, due_date, books(title))`, { count: 'exact' })

  if (status)   query = query.eq('status', status)
  if (memberId) query = query.eq('member_id', memberId)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error
  return { data: data ?? [], count: count ?? 0 }
}

export async function getUnpaidFinesByMember(memberId) {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('fines')
    .select('*')
    .eq('member_id', memberId)
    .eq('status', 'unpaid')
  if (error) throw error
  return data ?? []
}

// ── Dashboard ────────────────────────────────────────────────

export async function getDashboardStats() {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase.from('v_dashboard_stats').select('*').single()
  if (error) throw error
  return data ?? {}
}

// ── Categories ───────────────────────────────────────────────

export async function getCategories() {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('book_categories').select('*').order('name')
  if (error) throw error
  return data ?? []
}
