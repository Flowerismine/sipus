// app/api/books/route.js
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { searchParams } = new URL(request.url)

    const page     = parseInt(searchParams.get('page')     || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '10')
    const search   = searchParams.get('search')   || ''
    const category = searchParams.get('category') || ''
    const available = searchParams.get('available') === 'true'

    let query = supabase
      .from('books')
      .select('*, book_categories(id, name)', { count: 'exact' })

    if (search)    query = query.or(`title.ilike.%${search}%,author.ilike.%${search}%,isbn.ilike.%${search}%`)
    if (category)  query = query.eq('category_id', category)
    if (available) query = query.gt('stock', 0)

    query = query
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({
      data,
      count,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { data, error } = await supabase
      .from('books')
      .insert([{ ...body, stock: body.total_stock }])
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
