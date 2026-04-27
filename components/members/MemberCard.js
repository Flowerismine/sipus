// components/members/MemberCard.js
import Link from 'next/link'
import { Phone, Mail, Calendar } from 'lucide-react'
import { MemberStatusBadge } from '@/components/ui/Badge'
import { formatDate, getInitials } from '@/lib/utils'

export default function MemberCard({ member }) {
  const { id, name, nim, email, phone, status, member_since } = member

  return (
    <Link href={`/dashboard/members/${id}`}>
      <div className="card group hover:border-primary-200 hover:shadow-md transition-all duration-200 p-5 h-full cursor-pointer">
        {/* Top: avatar + name */}
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700 group-hover:bg-primary-200 transition-colors">
            {getInitials(name)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 truncate group-hover:text-primary-700 transition-colors text-sm">
              {name}
            </h3>
            {nim && (
              <p className="text-xs text-gray-400 font-mono">{nim}</p>
            )}
          </div>
          <MemberStatusBadge status={status} />
        </div>

        {/* Details */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Mail size={12} className="flex-shrink-0 text-gray-300" />
            <span className="truncate">{email}</span>
          </div>
          {phone && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Phone size={12} className="flex-shrink-0 text-gray-300" />
              <span>{phone}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Calendar size={12} className="flex-shrink-0 text-gray-300" />
            <span>Bergabung {formatDate(member_since, 'MMM yyyy')}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
