// app/api/reservations/route.js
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
      .from('reservations')
      .select(`
        *,
        books(id, title, author, cover_url, stock),
        members(id, name, nim, email)
      `, { count: 'exact' })

    if (status)   query = query.eq('status', status)
    if (memberId) query = query.eq('member_id', memberId)

    query = query
      .order('queue_number', { ascending: true })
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

    const { book_id, member_id } = await request.json()

    // Cek duplikasi reservasi aktif
    const { count } = await supabase
      .from('reservations').select('id', { count: 'exact' })
      .eq('book_id', book_id).eq('member_id', member_id)
      .in('status', ['pending', 'ready'])

    if (count > 0)
      return NextResponse.json({ error: 'Reservasi aktif untuk buku ini sudah ada' }, { status: 409 })

    const expiresAt = new Date(Date.now() + 3 * 86400000).toISOString()

    const { data, error } = await supabase
      .from('reservations')
      .insert([{ book_id, member_id, status: 'pending', expires_at: expiresAt }])
      .select('*, books(title), members(name)')
      .single()

    if (error) throw error
    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { reservationId, action } = await request.json()
    const updateMap = {
      ready:     { status: 'ready', expires_at: new Date(Date.now() + 3 * 86400000).toISOString() },
      cancel:    { status: 'cancelled' },
      fulfil:    { status: 'fulfilled' },
    }

    if (!updateMap[action])
      return NextResponse.json({ error: 'Action tidak valid' }, { status: 400 })

    const { data, error } = await supabase
      .from('reservations').update(updateMap[action])
      .eq('id', reservationId).select().single()

    if (error) throw error
    return NextResponse.json({ data })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
