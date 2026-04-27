// app/api/dashboard/route.js
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'stats'

    if (type === 'stats') {
      const { data, error } = await supabase.from('v_dashboard_stats').select('*').single()
      if (error) throw error
      return NextResponse.json({ data })
    }

    if (type === 'monthly') {
      const months = parseInt(searchParams.get('months') || '6')
      const { data, error } = await supabase.rpc('get_monthly_loan_stats', { months_back: months })
      if (error) throw error
      return NextResponse.json({ data })
    }

    if (type === 'overdue') {
      const { data, error } = await supabase.rpc('get_overdue_loans')
      if (error) throw error
      return NextResponse.json({ data })
    }

    if (type === 'due-soon') {
      const days = parseInt(searchParams.get('days') || '3')
      const { data, error } = await supabase.rpc('get_due_soon_loans', { days_ahead: days })
      if (error) throw error
      return NextResponse.json({ data })
    }

    return NextResponse.json({ error: 'Type tidak valid' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
