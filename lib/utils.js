// ============================================================
// lib/utils.js
// Utility Functions untuk SIPUS
// ============================================================

import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistance, differenceInDays, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { FINE_SETTINGS } from './constants'

// ============================================================
// CSS Class Utility
// ============================================================
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// ============================================================
// Date Utilities
// ============================================================
export function formatDate(date, pattern = 'dd MMMM yyyy') {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, pattern, { locale: localeId })
}

export function formatDateTime(date) {
  return formatDate(date, 'dd MMMM yyyy, HH:mm')
}

export function formatDateShort(date) {
  return formatDate(date, 'dd/MM/yyyy')
}

export function timeAgo(date) {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatDistance(d, new Date(), { addSuffix: true, locale: localeId })
}

export function getDaysOverdue(dueDate) {
  if (!dueDate) return 0
  const due = typeof dueDate === 'string' ? parseISO(dueDate) : dueDate
  const days = differenceInDays(new Date(), due)
  return Math.max(0, days)
}

export function calculateDueDate(loanDate = new Date(), days = FINE_SETTINGS.MAX_LOAN_DAYS) {
  const date = new Date(loanDate)
  date.setDate(date.getDate() + days)
  return date
}

// ============================================================
// Currency Utilities
// ============================================================
export function formatCurrency(amount) {
  if (amount === null || amount === undefined) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function calculateFine(dueDate, returnDate = new Date()) {
  const overdueDays = getDaysOverdue(dueDate)
  return overdueDays * FINE_SETTINGS.PER_DAY
}

// ============================================================
// String Utilities
// ============================================================
export function truncate(str, maxLength = 50) {
  if (!str) return ''
  return str.length > maxLength ? str.slice(0, maxLength) + '...' : str
}

export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getInitials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase()
}

// ============================================================
// Number Utilities
// ============================================================
export function formatNumber(num) {
  if (num === null || num === undefined) return '-'
  return new Intl.NumberFormat('id-ID').format(num)
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

// ============================================================
// Pagination Utilities
// ============================================================
export function getPaginationRange(currentPage, totalPages, delta = 2) {
  const range = []
  const rangeWithDots = []

  for (
    let i = Math.max(2, currentPage - delta);
    i <= Math.min(totalPages - 1, currentPage + delta);
    i++
  ) {
    range.push(i)
  }

  if (currentPage - delta > 2) rangeWithDots.push(1, '...')
  else rangeWithDots.push(1)

  rangeWithDots.push(...range)

  if (currentPage + delta < totalPages - 1) rangeWithDots.push('...', totalPages)
  else if (totalPages > 1) rangeWithDots.push(totalPages)

  return rangeWithDots
}

// ============================================================
// File Utilities
// ============================================================
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B'
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`
}

export function isValidImageFile(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  return validTypes.includes(file.type)
}

export function isValidISBN(isbn) {
  const cleaned = isbn.replace(/[-\s]/g, '')
  return cleaned.length === 10 || cleaned.length === 13
}

// ============================================================
// Error Handling
// ============================================================
export function getErrorMessage(error) {
  if (typeof error === 'string') return error
  if (error?.message) return error.message
  if (error?.error_description) return error.error_description
  return 'Terjadi kesalahan yang tidak diketahui'
}
