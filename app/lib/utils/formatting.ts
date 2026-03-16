const daLocale = 'da-DK'

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(daLocale).format(value)
}

export function formatCurrency(value: number, unit = 'DKK'): string {
  if (unit === 'mia. kr.') {
    return `${formatDecimal(value, 1)} mia. kr.`
  }
  if (unit === 'mio. kr.') {
    return `${formatDecimal(value, 1)} mio. kr.`
  }
  return new Intl.NumberFormat(daLocale, {
    style: 'currency',
    currency: 'DKK',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatPercentage(value: number, decimals = 1): string {
  return `${formatDecimal(value, decimals)} %`
}

export function formatDecimal(value: number, decimals = 1): string {
  return new Intl.NumberFormat(daLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  return new Intl.DateTimeFormat(daLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate)
  return new Intl.DateTimeFormat(daLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatRelativeTime(isoDate: string): string {
  const now = Date.now()
  const then = new Date(isoDate).getTime()
  const diffMs = now - then
  const diffMinutes = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)
  const diffDays = Math.floor(diffMs / 86_400_000)

  if (diffMinutes < 1) return 'Lige nu'
  if (diffMinutes < 60) return `${diffMinutes} min. siden`
  if (diffHours < 24) return `${diffHours} timer siden`
  if (diffDays < 7) return `${diffDays} dage siden`
  return formatShortDate(isoDate)
}

export function formatAxisLabel(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${formatDecimal(value / 1_000_000, 1)}M`
  }
  if (Math.abs(value) >= 1_000) {
    return `${formatDecimal(value / 1_000, 0)}K`
  }
  return formatNumber(value)
}
