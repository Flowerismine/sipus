'use client'

// components/layout/DashboardShell.jsx
// Client wrapper: mengelola state sidebar (mobile overlay + desktop collapse)

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Header  from '@/components/layout/Header'

export default function DashboardShell({ user, role, children }) {
  // Desktop: sidebar collapsed/expanded
  const [collapsed, setCollapsed] = useState(false)
  // Mobile: sidebar open/closed (overlay)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Simpan preferensi collapsed ke localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sipus_sidebar_collapsed')
      if (saved !== null) setCollapsed(JSON.parse(saved))
    } catch {}
  }, [])

  const toggleCollapse = useCallback(() => {
    setCollapsed(prev => {
      const next = !prev
      try { localStorage.setItem('sipus_sidebar_collapsed', JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const openMobile  = () => setMobileOpen(true)
  const closeMobile = () => setMobileOpen(false)

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">

      {/* ── Mobile overlay backdrop ────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ───────────────────────────────────────── */}
      <Sidebar
        role={role}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
      />

      {/* ── Konten kanan ──────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header
          user={user}
          role={role}
          onOpenMobileSidebar={openMobile}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
