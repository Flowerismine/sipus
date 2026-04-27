'use client'

import { useState, useEffect } from 'react'

/**
 * Hook untuk debounce nilai input (mengurangi frekuensi pemanggilan API)
 * @param {*} value - Nilai yang akan di-debounce
 * @param {number} delay - Delay dalam milliseconds (default: 350ms)
 * @returns {*} Nilai yang sudah di-debounce
 */
export function useDebounce(value, delay = 350) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}
