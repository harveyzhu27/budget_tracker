'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useApp } from '@/lib/context'
import { useTheme } from '@/lib/theme'
import {
  formatMoney, formatWeekLabel, formatMonthLabel,
  transactionsInWeek, transactionsInMonth,
  getTotalWeeklySpend, getTotalMonthlySpend,
  getTotalWeeklyBudget,
  getWeeklySpentByCategory, getMonthlySpentByCategory,
  effectiveWeeklyIncome,
} from '@/lib/utils'
import { format, parseISO } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

type ViewMode = 'week' | 'month'

export default function Dashboard() {
  const { state, weekOffset, setWeekOffset } = useApp()
  const { dark } = useTheme()
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [monthOffset, setMonthOffset] = useState(0)
  const [chartMode, setChartMode] = useState<'bar' | 'progress'>('progress')

  const weeklyInc = effectiveWeeklyIncome(state)
  const WEEKS_PER_MONTH = 52 / 12

  // ── Weekly data ──────────────────────────────────────────────
  const weekTx = transactionsInWeek(state.transactions, weekOffset)
  const totalWeeklySpent = getTotalWeeklySpend(state.transactions, weekOffset)
  const totalWeeklyBudget = getTotalWeeklyBudget(state.categories)
  const weekIncTx = weekTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const effectiveWeekIncome = weeklyInc + weekIncTx
  const weekNet = effectiveWeekIncome - totalWeeklySpent
  const weekBudgetPct = totalWeeklyBudget > 0 ? Math.min(100, Math.round(totalWeeklySpent / totalWeeklyBudget * 100)) : 0

  const catWeeklyData = state.categories.map(cat => ({
    ...cat,
    spent: getWeeklySpentByCategory(state.transactions, cat.id, weekOffset),
    budget: cat.weeklyBudget,
  }))

  const recentWeek = [...weekTx]
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, 6)

  // ── Monthly data ─────────────────────────────────────────────
  const monthTx = transactionsInMonth(state.transactions, monthOffset)
  const totalMonthlySpent = getTotalMonthlySpend(state.transactions, monthOffset)
  const monthlyBudget = totalWeeklyBudget * WEEKS_PER_MONTH
  const monthIncTx = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const effectiveMonthIncome = weeklyInc * WEEKS_PER_MONTH + monthIncTx
  const monthNet = monthIncTx - totalMonthlySpent
  const monthBudgetPct = monthlyBudget > 0 ? Math.min(100, Math.round(totalMonthlySpent / monthlyBudget * 100)) : 0

  const catMonthlyData = state.categories.map(cat => ({
    ...cat,
    spent: getMonthlySpentByCategory(state.transactions, cat.id, monthOffset),
    budget: cat.weeklyBudget * WEEKS_PER_MONTH,
  }))

  const recentMonth = [...monthTx]
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, 8)

  // ── Active view values ────────────────────────────────────────
  const isMonth = viewMode === 'month'
  const totalSpent = isMonth ? totalMonthlySpent : totalWeeklySpent
  const totalBudget = isMonth ? monthlyBudget : totalWeeklyBudget
  const effectiveIncome = isMonth ? monthIncTx : effectiveWeekIncome
  const net = isMonth ? monthNet : weekNet
  const budgetUsedPct = isMonth ? monthBudgetPct : weekBudgetPct
  const catData = isMonth ? catMonthlyData : catWeeklyData
  const recent = isMonth ? recentMonth : recentWeek

  const tickColor = dark ? '#9ca3af' : '#6b7280'
  const gridColor = dark ? '#374151' : '#f0f0f0'

  return (
    <div className="space-y-4">
      {/* View mode + navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => isMonth ? setMonthOffset(monthOffset - 1) : setWeekOffset(weekOffset - 1)}
          className="btn p-2"
          aria-label="Previous"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
            {isMonth ? formatMonthLabel(monthOffset) : formatWeekLabel(weekOffset)}
          </span>
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs font-medium">
            <button
              className={`px-3 py-1.5 transition-colors ${!isMonth ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              onClick={() => setViewMode('week')}
            >
              Week
            </button>
            <button
              className={`px-3 py-1.5 transition-colors ${isMonth ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              onClick={() => setViewMode('month')}
            >
              Month
            </button>
          </div>
        </div>

        <button
          onClick={() => isMonth ? setMonthOffset(Math.min(0, monthOffset + 1)) : setWeekOffset(Math.min(0, weekOffset + 1))}
          className="btn p-2"
          disabled={(isMonth ? monthOffset : weekOffset) === 0}
          aria-label="Next"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="metric-card">
          <p className="label">Spent</p>
          <p className="text-xl font-semibold text-red-600">{formatMoney(totalSpent)}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">of {formatMoney(totalBudget)} budgeted</p>
        </div>
        <div className="metric-card">
          <p className="label">{isMonth ? 'Received' : 'Income'}</p>
          <p className="text-xl font-semibold text-emerald-600">{formatMoney(effectiveIncome)}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {isMonth ? 'income transactions' : 'this week'}
          </p>
        </div>
        <div className="metric-card">
          <p className="label">Net</p>
          <p className={`text-xl font-semibold flex items-center gap-1 ${net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {net > 0 ? <TrendingUp size={16} /> : net < 0 ? <TrendingDown size={16} /> : <Minus size={16} />}
            {formatMoney(Math.abs(net))}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{net >= 0 ? 'surplus' : 'deficit'}</p>
        </div>
      </div>

      {/* Overall budget bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
            {isMonth ? 'Monthly' : 'Weekly'} budget
          </span>
          <span className="text-sm text-gray-500 dark:text-gray-400">{budgetUsedPct}% used</span>
        </div>
        <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${budgetUsedPct > 90 ? 'bg-red-500' : budgetUsedPct > 70 ? 'bg-amber-500' : 'bg-brand-500'}`}
            style={{ width: `${budgetUsedPct}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-400 dark:text-gray-500">
          <span>{formatMoney(totalSpent)} spent</span>
          <span>{formatMoney(Math.max(0, totalBudget - totalSpent))} remaining</span>
        </div>
      </div>

      {/* Category breakdown */}
      {state.categories.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">By category</span>
            <div className="flex gap-1">
              <button onClick={() => setChartMode('progress')} className={`btn py-1 px-2 text-xs ${chartMode === 'progress' ? 'bg-gray-100 dark:bg-gray-700' : ''}`}>Bars</button>
              <button onClick={() => setChartMode('bar')} className={`btn py-1 px-2 text-xs ${chartMode === 'bar' ? 'bg-gray-100 dark:bg-gray-700' : ''}`}>Chart</button>
            </div>
          </div>

          {chartMode === 'progress' ? (
            <div className="space-y-3">
              {catData.map(cat => {
                const pct = cat.budget > 0 ? Math.min(100, Math.round(cat.spent / cat.budget * 100)) : 0
                const over = cat.spent > cat.budget && cat.budget > 0
                return (
                  <div key={cat.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 dark:text-gray-200">{cat.name}</span>
                      <span className={over ? 'text-red-600 font-medium' : 'text-gray-500 dark:text-gray-400'}>
                        {formatMoney(cat.spent)} / {formatMoney(cat.budget)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: over ? '#ef4444' : cat.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div style={{ height: Math.max(160, catData.length * 40) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catData} layout="vertical" margin={{ left: 8, right: 40, top: 4, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: tickColor }} tickFormatter={v => `$${v}`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: tickColor }} width={90} />
                  <Tooltip
                    formatter={(v: number) => formatMoney(v)}
                    contentStyle={{ background: dark ? '#1f2937' : '#fff', border: `1px solid ${dark ? '#374151' : '#e5e7eb'}`, borderRadius: 8 }}
                    labelStyle={{ color: dark ? '#f3f4f6' : '#111827' }}
                  />
                  <Bar dataKey="spent" radius={[0, 4, 4, 0]}>
                    {catData.map(cat => <Cell key={cat.id} fill={cat.color} />)}
                  </Bar>
                  <Bar dataKey="budget" radius={[0, 4, 4, 0]} fill={dark ? '#374151' : '#e5e7eb'} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Recent transactions */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-3">
          Recent {isMonth ? 'this month' : 'this week'}
        </p>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">
            No transactions {isMonth ? 'this month' : 'this week'} yet.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {recent.map(tx => {
              const cat = state.categories.find(c => c.id === tx.categoryId)
              return (
                <li key={tx.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm text-gray-800 dark:text-gray-100">{tx.description}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                      {cat?.name ?? 'Uncategorized'} · {format(parseISO(tx.date), 'MMM d')}
                    </p>
                  </div>
                  <span className={`text-sm font-medium ${tx.type === 'expense' ? 'text-red-600' : 'text-emerald-600'}`}>
                    {tx.type === 'expense' ? '-' : '+'}{formatMoney(tx.amount)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
