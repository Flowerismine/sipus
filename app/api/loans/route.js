// app/api/loans/route.js
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { searchParams } = new URL(request.url)

    const page     = parseInt(searchParams.get('page')     || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '10')
    const status   = searchParams.get('status')   || ''
    const memberId = searchParams.get('memberId') || ''

    let query = supabase
      .from('loans')
      .select(`
        *,
        books(id, title, author, cover_url),
        members(id, name, nim, email)
      `, { count: 'exact' })

    if (status)   query = query.eq('status', status)
    if (memberId) query = query.eq('member_id', memberId)

    query = query
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ data, count, page, pageSize })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { book_id, member_id, notes } = await request.json()

    // Cek stok
    const { data: book } = await supabase
      .from('books').select('stock, title').eq('id', book_id).single()
    if (!book || book.stock <= 0)
      return NextResponse.json({ error: 'Stok buku tidak tersedia' }, { status: 400 })

    // Cek batas pinjam
    const { count: activeCount } = await supabase
      .from('loans').select('id', { count: 'exact' })
      .eq('member_id', member_id).in('status', ['active', 'overdue'])
    if (activeCount >= 3)
      return NextResponse.json({ error: 'Anggota telah mencapai batas maksimal peminjaman' }, { status: 400 })

    const today   = new Date().toISOString().split('T')[0]
    const dueDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('loans')
      .insert([{ book_id, member_id, loan_date: today, due_date: dueDate, status: 'active', notes }])
      .select('*, books(title), members(name)')
      .single()

    if (error) throw error
    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
