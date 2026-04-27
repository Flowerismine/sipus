import { redirect } from 'next/navigation'
export default function LegacyBookDetail({ params }) { redirect(`/admin/books/${params.id}`) }
