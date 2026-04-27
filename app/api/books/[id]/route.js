// app/api/books/[id]/route.js
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET /api/books/:id
export async function GET(_req, { params }) {
  try {
    const supabase = createSupabaseServerClient()
    const { data, error } = await supabase
      .from('books')
      .select('*, book_categories(id, name)')
      .eq('id', params.id)
      .single()

    if (error) return NextResponse.json({ error: 'Buku tidak ditemukan' }, { status: 404 })
    return NextResponse.json({ data })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// PATCH /api/books/:id
export async function PATCH(request, { params }) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { data, error } = await supabase
      .from('books')
      .update(body)
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ data })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// DELETE /api/books/:id
export async function DELETE(_req, { params }) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Cek role admin
    const role = session.user.user_metadata?.role
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Hanya admin yang bisa menghapus buku' }, { status: 403 })
    }

    // Cek apakah ada peminjaman aktif
    const { count } = await supabase
      .from('loans')
      .select('id', { count: 'exact' })
      .eq('book_id', params.id)
      .in('status', ['active', 'overdue'])

    if (count > 0) {
      return NextResponse.json(
        { error: `Tidak bisa menghapus buku yang sedang dipinjam (${count} peminjaman aktif)` },
        { status: 409 }
      )
    }

    const { error } = await supabase.from('books').delete().eq('id', params.id)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
