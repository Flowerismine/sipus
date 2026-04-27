'use client'
// hooks/useDashboard.js

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export function useDashboardStats() {
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetchStats = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('v_dashboard_stats')
        .select('*')
        .single()
      if (error) throw error
      setStats(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStats() }, [])

  return { stats, loading, error, refetch: fetchStats }
}

export function useMonthlyLoanStats(monthsBack = 6) {
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.rpc('get_monthly_loan_stats', { months_back: monthsBack })
      .then(({ data, error }) => {
        if (!error && data) setData(data)
        setLoading(false)
      })
  }, [monthsBack])

  return { data, loading }
}

export function useOverdueLoans() {
  const [loans, setLoans]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.rpc('get_overdue_loans')
      .then(({ data, error }) => {
        if (!error && data) setLoans(data)
        setLoading(false)
      })
  }, [])

  return { loans, loading }
}

export function useDueSoonLoans(daysAhead = 3) {
  const [loans, setLoans]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.rpc('get_due_soon_loans', { days_ahead: daysAhead })
      .then(({ data, error }) => {
        if (!error && data) setLoans(data)
        setLoading(false)
      })
  }, [daysAhead])

  return { loans, loading }
}
