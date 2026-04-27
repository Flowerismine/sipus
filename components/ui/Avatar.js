// components/ui/Avatar.js
import Image from 'next/image'
import { cn, getInitials } from '@/lib/utils'

const sizes = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
  '2xl': 'h-20 w-20 text-2xl',
}

const colors = [
  'bg-blue-100 text-blue-700',
  'bg-green-100 text-green-700',
  'bg-purple-100 text-purple-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
  'bg-teal-100 text-teal-700',
]

function getColor(name = '') {
  const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return colors[sum % colors.length]
}

/**
 * Avatar component
 * @param {{ name, src, size, className, showRing }} props
 */
export default function Avatar({ name = '', src = null, size = 'md', className, showRing = false }) {
  const initials = getInitials(name)
  const color    = getColor(name)

  return (
    <div className={cn(
      'relative inline-flex flex-shrink-0 items-center justify-center rounded-full font-bold select-none overflow-hidden',
      sizes[size],
      !src && color,
      showRing && 'ring-2 ring-white ring-offset-1',
      className
    )}>
      {src ? (
        <Image src={src} alt={name} fill sizes="80px" className="object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  )
}

/** Avatar group (tumpuk beberapa avatar) */
export function AvatarGroup({ avatars = [], max = 3, size = 'sm' }) {
  const visible  = avatars.slice(0, max)
  const overflow = avatars.length - max

  return (
    <div className="flex items-center">
      {visible.map((av, i) => (
        <div key={i} className={cn('-ml-2 first:ml-0', `z-${max - i}`)}>
          <Avatar name={av.name} src={av.src} size={size} showRing />
        </div>
      ))}
      {overflow > 0 && (
        <div className={cn(
          '-ml-2 flex items-center justify-center rounded-full bg-gray-200 text-gray-600 font-semibold ring-2 ring-white',
          sizes[size],
        )}>
          +{overflow}
        </div>
      )}
    </div>
  )
}
