import { Transaction, Category, AppState } from './types'
import { startOfWeek, endOfWeek, addWeeks, startOfMonth, endOfMonth, addMonths, format, parseISO, isWithinInterval } from 'date-fns'

export function getWeekRange(offset: number): { start: Date; end: Date } {
  const base = addWeeks(new Date(), offset)
  return {
    start: startOfWeek(base, { weekStartsOn: 1 }),
    end: endOfWeek(base, { weekStartsOn: 1 }),
  }
}

export function formatWeekLabel(offset: number): string {
  if (offset === 0) return 'This week'
  if (offset === -1) return 'Last week'
  const { start, end } = getWeekRange(offset)
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d')}`
}

export function transactionsInWeek(transactions: Transaction[], offset: number): Transaction[] {
  const { start, end } = getWeekRange(offset)
  return transactions.filter(tx => {
    const d = parseISO(tx.date)
    return isWithinInterval(d, { start, end })
  })
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function getWeeklySpentByCategory(
  transactions: Transaction[],
  categoryId: string,
  weekOffset: number
): number {
  return transactionsInWeek(transactions, weekOffset)
    .filter(tx => tx.type === 'expense' && tx.categoryId === categoryId)
    .reduce((sum, tx) => sum + tx.amount, 0)
}

export function getTotalWeeklySpend(transactions: Transaction[], weekOffset: number): number {
  return transactionsInWeek(transactions, weekOffset)
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0)
}

export function getTotalWeeklyBudget(categories: Category[]): number {
  return categories.reduce((sum, c) => sum + c.weeklyBudget, 0)
}

export function effectiveWeeklyIncome(state: AppState): number {
  return state.payFrequency === 'biweekly' ? state.weeklyIncome / 2 : state.weeklyIncome
}

export function getWeeklySurplus(state: AppState): number {
  return effectiveWeeklyIncome(state) - getTotalWeeklyBudget(state.categories)
}

export function getMonthlySurplus(state: AppState): number {
  return getWeeklySurplus(state) * 4.33
}

export function getGoalETA(
  targetAmount: number,
  savedAmount: number,
  monthlySavings: number
): { months: number; date: Date } | null {
  const remaining = targetAmount - savedAmount
  if (remaining <= 0 || monthlySavings <= 0) return null
  const months = Math.ceil(remaining / monthlySavings)
  const date = new Date()
  date.setMonth(date.getMonth() + months)
  return { months, date }
}

export function getMonthRange(monthOffset: number): { start: Date; end: Date } {
  const base = addMonths(new Date(), monthOffset)
  return { start: startOfMonth(base), end: endOfMonth(base) }
}

export function formatMonthLabel(monthOffset: number): string {
  if (monthOffset === 0) return 'This month'
  if (monthOffset === -1) return 'Last month'
  return format(addMonths(new Date(), monthOffset), 'MMMM yyyy')
}

export function transactionsInMonth(transactions: Transaction[], monthOffset: number): Transaction[] {
  const { start, end } = getMonthRange(monthOffset)
  return transactions.filter(tx => isWithinInterval(parseISO(tx.date), { start, end }))
}

export function getTotalMonthlySpend(transactions: Transaction[], monthOffset: number): number {
  return transactionsInMonth(transactions, monthOffset)
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0)
}

export function getMonthlySpentByCategory(
  transactions: Transaction[],
  categoryId: string,
  monthOffset: number
): number {
  return transactionsInMonth(transactions, monthOffset)
    .filter(tx => tx.type === 'expense' && tx.categoryId === categoryId)
    .reduce((sum, tx) => sum + tx.amount, 0)
}

export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function parseCSVRow(row: Record<string, string>): {
  date: string
  description: string
  amount: number
  type: 'expense' | 'income'
  categoryName?: string
} | null {
  const dateStr = row['date'] || row['Date'] || row['DATE'] || ''
  const desc = row['description'] || row['Description'] || row['memo'] || row['Memo'] || ''
  const amtStr = row['amount'] || row['Amount'] || row['debit'] || row['Debit'] || ''
  const typeStr = (row['type'] || row['Type'] || 'expense').toLowerCase()
  const categoryName = (row['category'] || row['Category'] || '').trim() || undefined

  const amount = parseFloat(String(amtStr).replace(/[$,\s]/g, ''))
  if (!desc || isNaN(amount) || amount <= 0 || !dateStr) return null

  let date: Date
  try {
    date = new Date(dateStr)
    if (isNaN(date.getTime())) return null
  } catch {
    return null
  }

  return {
    date: format(date, 'yyyy-MM-dd'),
    description: desc.trim(),
    amount,
    type: typeStr.includes('income') ? 'income' : 'expense',
    categoryName,
  }
}
