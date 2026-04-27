// ============================================================
// lib/supabase.js
// Supabase Client — AMAN untuk Client Components & Server Components
// Untuk server-only usage (Session/RLS), gunakan lib/supabase-server.js
// ============================================================

import { createClient }               from '@supabase/supabase-js'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

const supabaseUrl      = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase URL atau Anon Key tidak ditemukan. ' +
    'Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY ' +
    'sudah diisi di .env.local'
  )
}

// ── 1. Client-side (Client Components) ───────────────────────
export const createSupabaseClient = () => createClientComponentClient()

// Singleton untuk operasi publik (OPAC, auth di client)
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession:   true,
    autoRefreshToken: true,
  },
})

// ── 2. Admin Client — Service Role, HANYA server-side! ────────
export const createSupabaseAdmin = () => {
  if (!supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY tidak ditemukan.')
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

// ── Helper: Upload cover buku ke Storage ──────────────────────
export async function uploadBookCover(file, bookId) {
  const fileExt  = file.name.split('.').pop()
  const fileName = `${bookId}-${Date.now()}.${fileExt}`
  const filePath = `covers/${fileName}`

  const { error } = await supabase.storage
    .from('book-covers')
    .upload(filePath, file, { cacheControl: '3600', upsert: true })

  if (error) throw error

  const { data: { publicUrl } } = supabase.storage
    .from('book-covers')
    .getPublicUrl(filePath)

  return publicUrl
}

// ── Helper: Hapus cover buku dari Storage ─────────────────────
export async function deleteBookCover(coverUrl) {
  if (!coverUrl) return
  const filePath = coverUrl.split('/storage/v1/object/public/book-covers/')[1]
  if (!filePath) return
  const { error } = await supabase.storage.from('book-covers').remove([filePath])
  if (error) console.error('Error deleting cover:', error)
}
