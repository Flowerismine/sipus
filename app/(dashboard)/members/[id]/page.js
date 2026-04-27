import { redirect } from 'next/navigation'
export default function LegacyMemberDetail({ params }) { redirect(`/admin/members/${params.id}`) }
