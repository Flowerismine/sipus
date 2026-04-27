// app/api/settings/route.js
// API endpoint untuk membaca & mengupdate app_settings
// GET  : Ambil semua settings (authenticated)
// PATCH: Update batch settings (admin only)

import { NextResponse }                from 'next/server'
import { createSupabaseServerClient }  from '@/lib/supabase-server'

export async function GET() {
  try {
    const sb = createSupabaseServerClient()
    const { data: { session } } = await sb.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data, error } = await sb
      .from('app_settings')
      .select('setting_key, setting_value')
      .order('setting_key')

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const settings = Object.fromEntries(data.map(r => [r.setting_key, r.setting_value]))
    return NextResponse.json({ settings })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const sb = createSupabaseServerClient()
    const { data: { session } } = await sb.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Cek role dari user_metadata (konsisten dengan auth.js & middleware)
    const role = session.user?.user_metadata?.role
    if (role !== 'admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await request.json()
    if (!body || typeof body !== 'object')
      return NextResponse.json({ error: 'Body harus berupa objek key-value' }, { status: 400 })

    const rows = Object.entries(body).map(([k, v]) => ({
      setting_key:   k,
      setting_value: String(v ?? ''),
    }))

    const { error } = await sb
      .from('app_settings')
      .upsert(rows, { onConflict: 'setting_key' })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true, updated: rows.length })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
