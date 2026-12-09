export function formatRupiah(amount: number): string {
  const isNegative = amount < 0
  const abs = Math.round(Math.abs(amount))
  const formatted = abs.toLocaleString('id-ID')
  return `${isNegative ? '-' : ''}Rp ${formatted}`
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('id-ID')
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function toDateInputValue(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function generateTransactionId(existingCount: number): string {
  const now = new Date()
  const y = String(now.getFullYear()).slice(-2)
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const seq = String(existingCount + 1).padStart(3, '0')
  const rand = Math.floor(10 + Math.random() * 89)
  return `TRX-${y}${m}${d}-${seq}${rand}`
}

export function generateProductId(): string {
  return `PRD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`
}
