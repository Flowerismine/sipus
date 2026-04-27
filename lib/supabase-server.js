// lib/supabase-server.js
// Server-only Supabase helpers — import hanya di Server Components & Server Actions
// JANGAN import di Client Components ('use client')

import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies }                      from 'next/headers'

/**
 * Supabase client untuk Server Components dan Route Handlers.
 * Otomatis membaca cookie session dari request.
 */
export const createSupabaseServerClient = () =>
  createServerComponentClient({ cookies })
