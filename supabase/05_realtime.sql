-- ============================================================
-- SIPUS - Sistem Informasi Perpustakaan
-- Supabase Realtime Setup
-- ============================================================
-- Aktifkan Realtime untuk tabel yang perlu update langsung
-- (tanpa refresh halaman)
-- ============================================================
-- Cara aktifkan di Dashboard:
-- Database → Replication → enable toggle per tabel
-- ATAU jalankan SQL di bawah ini
-- ============================================================


-- Aktifkan Realtime publication untuk tabel-tabel SIPUS
-- Catatan: Supabase menggunakan PostgreSQL logical replication

-- 1. Tambahkan tabel ke Supabase Realtime publication
ALTER PUBLICATION supabase_realtime
  ADD TABLE books, members, loans, fines, reservations;


-- ============================================================
-- Contoh penggunaan di React/Next.js (Client Component):
-- ============================================================
/*

// Contoh: real-time stok buku
import { supabase } from '@/lib/supabase'
import { useEffect } from 'react'

function useRealtimeBooks(onUpdate) {
  useEffect(() => {
    const channel = supabase
      .channel('books-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'books' },
        (payload) => onUpdate(payload)
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [onUpdate])
}

// Contoh: real-time peminjaman aktif
function useRealtimeLoans(memberId, onUpdate) {
  useEffect(() => {
    const channel = supabase
      .channel('loans-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'loans',
          filter: memberId ? `member_id=eq.${memberId}` : undefined,
        },
        (payload) => onUpdate(payload)
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [memberId, onUpdate])
}

// Contoh: notifikasi denda baru
function useRealtimeFines(memberId, onNew) {
  useEffect(() => {
    const channel = supabase
      .channel('fines-new')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'fines',
          filter: `member_id=eq.${memberId}`,
        },
        (payload) => onNew(payload.new)
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [memberId, onNew])
}

*/
