'use client'

import { useState } from 'react'
import { LayoutDashboard, List, Tag, Target, Moon, Sun } from 'lucide-react'
import Dashboard from '@/components/Dashboard'
import Transactions from '@/components/Transactions'
import Categories from '@/components/Categories'
import Savings from '@/components/Savings'
import { useTheme } from '@/lib/theme'

type Tab = 'dashboard' | 'transactions' | 'categories' | 'savings'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard',    label: 'Dashboard',    icon: <LayoutDashboard size={16} /> },
  { id: 'transactions', label: 'Transactions', icon: <List size={16} /> },
  { id: 'categories',  label: 'Categories',   icon: <Tag size={16} /> },
  { id: 'savings',     label: 'Savings',      icon: <Target size={16} /> },
]

export default function Home() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const { dark, toggle } = useTheme()

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-3xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <span className="font-semibold text-gray-900 dark:text-white text-sm tracking-tight">Budget tracker</span>
            <nav className="flex gap-1">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                    tab === t.id
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-medium'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              ))}
              <button
                onClick={toggle}
                className="ml-1 p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                aria-label="Toggle dark mode"
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {tab === 'dashboard'    && <Dashboard />}
        {tab === 'transactions' && <Transactions />}
        {tab === 'categories'   && <Categories />}
        {tab === 'savings'      && <Savings />}
      </main>
    </div>
  )
}
