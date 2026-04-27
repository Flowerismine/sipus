// app/api/loans/[id]/route.js
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET(_req, { params }) {
  try {
    const supabase = createSupabaseServerClient()
    const { data, error } = await supabase
      .from('loans')
      .select('*, books(id,title,author,cover_url), members(id,name,nim,email,phone)')
      .eq('id', params.id)
      .single()
    if (error) return NextResponse.json({ error: 'Peminjaman tidak ditemukan' }, { status: 404 })
    return NextResponse.json({ data })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// PATCH /api/loans/:id  — return, mark overdue, mark lost
export async function PATCH(request, { params }) {
  try {
    const supabase = createSupabaseServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { action, penalty_amount, return_date } = await request.json()

    // Ambil data loan saat ini
    const { data: loan, error: fetchErr } = await supabase
      .from('loans')
      .select('*, books(title)')
      .eq('id', params.id)
      .single()
    if (fetchErr || !loan) return NextResponse.json({ error: 'Peminjaman tidak ditemukan' }, { status: 404 })

    if (action === 'return') {
      // ── Proses pengembalian ──────────────────────────────
      const today = return_date || new Date().toISOString().split('T')[0]
      const overdueDays = Math.max(
        0,
        Math.floor((new Date(today) - new Date(loan.due_date)) / 86400000)
      )
      const fineAmount = overdueDays * 1000  // Rp 1.000/hari

      const { data, error } = await supabase
        .from('loans')
        .update({ status: 'returned', return_date: today, processed_by: session.user.id })
        .eq('id', params.id)
        .select().single()
      if (error) throw error

      // Buat denda jika terlambat
      if (fineAmount > 0) {
        await supabase.from('fines').insert([{
          loan_id:   params.id,
          member_id: loan.member_id,
          amount:    fineAmount,
          reason:    `Keterlambatan pengembalian ${overdueDays} hari`,
          status:    'unpaid',
        }])
      }

      return NextResponse.json({ data, fine_amount: fineAmount, overdue_days: overdueDays })

    } else if (action === 'lost') {
      // ── Tandai hilang ────────────────────────────────────
      const amount = penalty_amount || 150000  // Default Rp 150.000

      const { data, error } = await supabase
        .from('loans')
        .update({ status: 'lost', processed_by: session.user.id })
        .eq('id', params.id)
        .select().single()
      if (error) throw error

      await supabase.from('fines').insert([{
        loan_id:   params.id,
        member_id: loan.member_id,
        amount,
        reason:    `Buku hilang: "${loan.books?.title}"`,
        status:    'unpaid',
      }])

      // Kurangi total_stock buku
      await supabase.rpc('decrement_book_stock', { p_book_id: loan.book_id })
        .catch(() => {}) // Opsional — bisa dibuat manual juga

      return NextResponse.json({ data, fine_amount: amount })

    } else {
      return NextResponse.json({ error: 'Action tidak valid. Gunakan: return | lost' }, { status: 400 })
    }
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
