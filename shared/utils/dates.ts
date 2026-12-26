/*
 * Event dates are wall-clock values in Sao Paulo, kept as `YYYY-MM-DD` text.
 * Calculations use UTC only as a neutral calendar, so no time zone can move a day.
 */

const TIME_ZONE = 'America/Sao_Paulo'

export const monthNames = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

export const weekdayNames = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']

function toCalendar(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

function fromCalendar(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function isValidDate(value: string): boolean {
  if (!/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false
  const date = toCalendar(value)
  // An impossible day such as February 30 is either invalid or rolls over to another date.
  return !Number.isNaN(date.getTime()) && fromCalendar(date) === value
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** Today in Sao Paulo, wherever the code runs. */
export function getToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function formatShortDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('/')
}

/** `20 de março de 2027` */
export function formatLongDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return `${day} de ${monthNames[month! - 1]} de ${year}`
}

export function getWeekday(isoDate: string): string {
  return weekdayNames[toCalendar(isoDate).getUTCDay()]!
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const parts = []
  if (hours) parts.push(`${hours} ${hours === 1 ? 'hora' : 'horas'}`)
  if (rest) parts.push(`${rest} ${rest === 1 ? 'minuto' : 'minutos'}`)
  return parts.join(' e ')
}

/** Adds months to a `YYYY-MM` value. */
export function addMonths(yearMonth: string, amount: number): string {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Date(Date.UTC(year!, month! - 1 + amount, 1)).toISOString().slice(0, 7)
}

/** Every day shown in the calendar of a `YYYY-MM` month: whole weeks, starting on Sunday. */
export function getMonthGrid(yearMonth: string): string[] {
  const [year, month] = yearMonth.split('-').map(Number)
  const firstWeekday = new Date(Date.UTC(year!, month! - 1, 1)).getUTCDay()
  const dayCount = new Date(Date.UTC(year!, month!, 0)).getUTCDate()
  const cellCount = Math.ceil((firstWeekday + dayCount) / 7) * 7
  return Array.from({ length: cellCount }, (_, index) =>
    fromCalendar(new Date(Date.UTC(year!, month! - 1, index - firstWeekday + 1))))
}
