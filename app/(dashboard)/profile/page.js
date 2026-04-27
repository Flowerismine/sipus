import { redirect } from 'next/navigation'
export default function LegacyProfile() {
  // Middleware sudah handle role-based redirect,
  // tapi redirect ke /member/profile sebagai default
  redirect('/member/profile')
}
