export type TransactionType = 'expense' | 'income'

export interface Category {
  id: string
  name: string
  weeklyBudget: number
  color: string
}

export interface Transaction {
  id: string
  description: string
  amount: number
  categoryId: string
  type: TransactionType
  date: string // ISO date string YYYY-MM-DD
}

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  savedAmount: number
}

export interface AppState {
  weeklyIncome: number
  payFrequency: 'weekly' | 'biweekly'
  categories: Category[]
  transactions: Transaction[]
  goals: SavingsGoal[]
}

export const DEFAULT_COLORS = [
  '#4f6ef7', '#1D9E75', '#D85A30', '#7F77DD',
  '#BA7517', '#D4537E', '#639922', '#888780',
]

export const DEFAULT_STATE: AppState = {
  weeklyIncome: 0,
  payFrequency: 'weekly',
  categories: [
    { id: 'c1', name: 'Food & dining', weeklyBudget: 150, color: '#4f6ef7' },
    { id: 'c2', name: 'Transport', weeklyBudget: 80, color: '#1D9E75' },
    { id: 'c3', name: 'Entertainment', weeklyBudget: 60, color: '#D85A30' },
  ],
  transactions: [],
  goals: [],
}
