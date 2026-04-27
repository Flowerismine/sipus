// app/(dashboard)/member/fines/page.jsx
// Denda Saya — SIPUS
// Server Component · URL: /member/fines

import { requireMember }              from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link                           from 'next/link'
import {
  Receipt, AlertTriangle, CheckCircle, Clock,
  Building2, Smartphone, Info, ChevronRight,
} from 'lucide-react'

export const metadata = { title: 'Denda Saya | SIPUS' }

// ─── Data Fetcher ────────────────────────────────────────────────────────────
async function getMemberFines(userId) {
  const sb = createSupabaseServerClient()

  const { data: member } = await sb
    .from('members')
    .select('id, name, nim')
    .eq('user_id', userId)
    .single()

  if (!member) return { member: null, fines: [] }

  const { data, error } = await sb
    .from('fines')
    .select(`
      id, amount, reason, status, created_at, paid_at, waived_at, waived_note,
      loans(id, loan_date, due_date, return_date, books(title, author))
    `)
    .eq('member_id', member.id)
    .order('created_at', { ascending: false })

  return { member, fines: data ?? [] }
}

// ─── Sub: Fine Item Card ─────────────────────────────────────────────────────
function FineCard({ fine }) {
  const isUnpaid  = fine.status === 'unpaid'
  const isPaid    = fine.status === 'paid'
  const isWaived  = fine.status === 'waived'

  const statusMap = {
    unpaid: { label: 'Belum Lunas', cls: 'bg-red-100 text-red-700 border-red-200',   icon: AlertTriangle },
    paid:   { label: 'Lunas',       cls: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle },
    waived: { label: 'Dibebaskan',  cls: 'bg-gray-100 text-gray-600 border-gray-200', icon: Info },
  }
  const { label, cls, icon: Icon } = statusMap[fine.status] ?? statusMap.unpaid

  return (
    <div className={`rounded-xl border p-5 space-y-3 ${isUnpaid ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-800 text-sm line-clamp-1">
            {fine.loans?.books?.title ?? 'Buku'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{fine.loans?.books?.author ?? '-'}</p>
        </div>
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cls} whitespace-nowrap`}>
          <Icon size={11} />
          {label}
        </span>
      </div>

      {/* Detail */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <p className="text-gray-400">Alasan</p>
          <p className="text-gray-700 font-medium mt-0.5">{fine.reason}</p>
        </div>
        <div>
          <p className="text-gray-400">Jumlah Denda</p>
          <p className={`font-bold text-base mt-0.5 ${isUnpaid ? 'text-red-600' : 'text-gray-700'}`}>
            {formatCurrency(fine.amount)}
          </p>
        </div>
        <div>
          <p className="text-gray-400">Tgl Pinjam</p>
          <p className="text-gray-700">{formatDate(fine.loans?.loan_date)}</p>
        </div>
        <div>
          <p className="text-gray-400">Jatuh Tempo</p>
          <p className="text-gray-700">{formatDate(fine.loans?.due_date)}</p>
        </div>
        {fine.loans?.return_date && (
          <div>
            <p className="text-gray-400">Tgl Kembali</p>
            <p className="text-gray-700">{formatDate(fine.loans.return_date)}</p>
          </div>
        )}
        {isPaid && fine.paid_at && (
          <div>
            <p className="text-gray-400">Dibayar Pada</p>
            <p className="text-green-700 font-medium">{formatDate(fine.paid_at)}</p>
          </div>
        )}
        {isWaived && fine.waived_note && (
          <div className="col-span-2">
            <p className="text-gray-400">Catatan Pembebasan</p>
            <p className="text-gray-600 italic">{fine.waived_note}</p>
          </div>
        )}
        <div>
          <p className="text-gray-400">Dibuat</p>
          <p className="text-gray-600">{formatDate(fine.created_at)}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default async function MemberFinesPage() {
  const { session } = await requireMember()
  const { member, fines } = await getMemberFines(session.user.id)

  const unpaidFines = fines.filter(f => f.status === 'unpaid')
  const paidFines   = fines.filter(f => f.status !== 'unpaid')
  const totalUnpaid = unpaidFines.reduce((s, f) => s + (f.amount ?? 0), 0)

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Receipt size={24} className="text-red-500" />
          Denda Saya
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Daftar denda keterlambatan pengembalian buku.
        </p>
      </div>

      {/* Total Unpaid Banner */}
      {totalUnpaid > 0 ? (
        <div className="flex items-center gap-4 p-5 bg-red-50 border border-red-300 rounded-xl">
          <AlertTriangle className="text-red-500 shrink-0" size={24} />
          <div className="flex-1">
            <p className="font-bold text-red-800 text-lg">{formatCurrency(totalUnpaid)}</p>
            <p className="text-sm text-red-600 mt-0.5">
              Total denda belum lunas dari {unpaidFines.length} transaksi.
            </p>
          </div>
        </div>
      ) : (
        fines.length > 0 && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
            <CheckCircle className="text-green-500" size={20} />
            <p className="text-green-700 font-medium text-sm">Semua denda sudah lunas. 🎉</p>
          </div>
        )
      )}

      {/* Cara Membayar */}
      {totalUnpaid > 0 && (
        <div className="p-5 bg-blue-50 border border-blue-200 rounded-xl space-y-3">
          <h3 className="font-semibold text-blue-800 flex items-center gap-2">
            <Info size={16} />
            Cara Membayar Denda
          </h3>
          <div className="space-y-2">
            {[
              {
                icon: Building2,
                title: 'Langsung ke Meja Layanan',
                desc: 'Datang ke perpustakaan dan bayar denda langsung di meja layanan pada jam operasional.',
              },
              {
                icon: Smartphone,
                title: 'Hubungi Pustakawan',
                desc: 'Hubungi pustakawan via WhatsApp/telepon untuk konfirmasi pembayaran transfer.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <Icon size={16} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-blue-800">{title}</p>
                  <p className="text-xs text-blue-600 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-blue-500 border-t border-blue-200 pt-3 mt-3">
            * Pembayaran denda wajib dikonfirmasi oleh petugas perpustakaan. Keanggotaan akan otomatis aktif kembali setelah denda lunas.
          </p>
        </div>
      )}

      {/* Denda Belum Lunas */}
      {unpaidFines.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-500" />
            Belum Lunas ({unpaidFines.length})
          </h2>
          <div className="space-y-3">
            {unpaidFines.map(fine => (
              <FineCard key={fine.id} fine={fine} />
            ))}
          </div>
        </section>
      )}

      {/* Riwayat Lunas/Dibebaskan */}
      {paidFines.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <CheckCircle size={16} className="text-green-500" />
            Riwayat Selesai ({paidFines.length})
          </h2>
          <div className="space-y-3">
            {paidFines.map(fine => (
              <FineCard key={fine.id} fine={fine} />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {fines.length === 0 && (
        <div className="text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <CheckCircle size={40} className="mx-auto text-green-400 mb-3" />
          <p className="text-gray-600 font-medium">Kamu belum pernah terkena denda.</p>
          <p className="text-gray-400 text-sm mt-1">Terus jaga rekam jejak yang baik! 👍</p>
          <Link href="/" className="mt-4 inline-flex items-center gap-1 text-blue-600 text-sm hover:underline">
            Jelajahi katalog buku <ChevronRight size={14} />
          </Link>
        </div>
      )}

    </div>
  )
}
