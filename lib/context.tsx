'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { AppState, DEFAULT_STATE, Category, Transaction, SavingsGoal, DEFAULT_COLORS } from './types'
import { generateId } from './utils'

interface AppContextValue {
  state: AppState
  weekOffset: number
  setWeekOffset: (offset: number) => void
  addTransaction: (tx: Omit<Transaction, 'id'>) => void
  deleteTransaction: (id: string) => void
  addCategory: (cat: Omit<Category, 'id' | 'color'>) => void
  updateCategory: (id: string, updates: Partial<Pick<Category, 'name' | 'weeklyBudget'>>) => void
  deleteCategory: (id: string) => void
  setWeeklyIncome: (income: number) => void
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => void
  deleteGoal: (id: string) => void
  importTransactions: (txs: (Omit<Transaction, 'id'> & { categoryName?: string })[], defaultCategoryId: string) => number
  setPayFrequency: (freq: 'weekly' | 'biweekly') => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE)
  const [weekOffset, setWeekOffset] = useState(0)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('budgetApp_v2')
      if (stored) {
        const parsed = JSON.parse(stored)
        setState({ ...DEFAULT_STATE, ...parsed })
      }
    } catch {}
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) localStorage.setItem('budgetApp_v2', JSON.stringify(state))
  }, [state, hydrated])

  function update(fn: (prev: AppState) => AppState) {
    setState(prev => fn(prev))
  }

  function addTransaction(tx: Omit<Transaction, 'id'>) {
    update(s => ({ ...s, transactions: [...s.transactions, { ...tx, id: generateId() }] }))
  }

  function deleteTransaction(id: string) {
    update(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }))
  }

  function addCategory(cat: Omit<Category, 'id' | 'color'>) {
    const color = DEFAULT_COLORS[state.categories.length % DEFAULT_COLORS.length]
    update(s => ({ ...s, categories: [...s.categories, { ...cat, id: generateId(), color }] }))
  }

  function updateCategory(id: string, updates: Partial<Pick<Category, 'name' | 'weeklyBudget'>>) {
    update(s => ({ ...s, categories: s.categories.map(c => c.id === id ? { ...c, ...updates } : c) }))
  }

  function deleteCategory(id: string) {
    update(s => ({ ...s, categories: s.categories.filter(c => c.id !== id) }))
  }

  function setWeeklyIncome(income: number) {
    update(s => ({ ...s, weeklyIncome: income }))
  }

  function setPayFrequency(freq: 'weekly' | 'biweekly') {
    update(s => ({ ...s, payFrequency: freq }))
  }

  function addGoal(goal: Omit<SavingsGoal, 'id'>) {
    update(s => ({ ...s, goals: [...s.goals, { ...goal, id: generateId() }] }))
  }

  function deleteGoal(id: string) {
    update(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }))
  }

  function importTransactions(txs: (Omit<Transaction, 'id'> & { categoryName?: string })[], defaultCategoryId: string): number {
    update(s => {
      const newTxs = txs.map(({ categoryName, ...tx }) => {
        let categoryId = defaultCategoryId
        if (categoryName) {
          const match = s.categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase())
          if (match) categoryId = match.id
        }
        return { ...tx, id: generateId(), categoryId }
      })
      return { ...s, transactions: [...s.transactions, ...newTxs] }
    })
    return txs.length
  }

  if (!hydrated) return null

  return (
    <AppContext.Provider value={{
      state, weekOffset, setWeekOffset,
      addTransaction, deleteTransaction,
      addCategory, updateCategory, deleteCategory,
      setWeeklyIncome,
      addGoal, deleteGoal,
      importTransactions,
      setPayFrequency,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
