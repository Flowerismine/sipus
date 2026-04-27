// app/api/fines/route.js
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
      .from('fines')
      .select(`
        *,
        members(id, name, nim, email),
        loans(id, loan_date, due_date, books(title))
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

// PATCH /api/fines — Bayar atau bebaskan denda
export async function PATCH(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { fineId, action, note } = await request.json()
    if (!fineId || !['pay', 'waive'].includes(action))
      return NextResponse.json({ error: 'Parameter tidak valid' }, { status: 400 })

    const updateData = action === 'pay'
      ? { status: 'paid', paid_at: new Date().toISOString() }
      : { status: 'waived', waived_by: session.user.id, waived_at: new Date().toISOString(), waived_note: note || '' }

    const { data, error } = await supabase
      .from('fines').update(updateData).eq('id', fineId).select().single()

    if (error) throw error
    return NextResponse.json({ data })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
