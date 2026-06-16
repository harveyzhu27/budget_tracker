'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useApp } from '@/lib/context'
import {
  formatMoney, formatWeekLabel, transactionsInWeek,
  getTotalWeeklySpend, getTotalWeeklyBudget, getWeeklySpentByCategory,
} from '@/lib/utils'
import { format, parseISO } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

export default function Dashboard() {
  const { state, weekOffset, setWeekOffset } = useApp()
  const [chartMode, setChartMode] = useState<'bar' | 'progress'>('progress')

  const weekTx = transactionsInWeek(state.transactions, weekOffset)
  const totalSpent = getTotalWeeklySpend(state.transactions, weekOffset)
  const totalBudget = getTotalWeeklyBudget(state.categories)
  const weekIncome = weekTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const effectiveIncome = state.weeklyIncome + weekIncome
  const net = effectiveIncome - totalSpent
  const budgetUsedPct = totalBudget > 0 ? Math.min(100, Math.round(totalSpent / totalBudget * 100)) : 0

  const catData = state.categories.map(cat => ({
    ...cat,
    spent: getWeeklySpentByCategory(state.transactions, cat.id, weekOffset),
  }))

  const recent = [...weekTx]
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, 6)

  return (
    <div className="space-y-4">
      {/* Week selector */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setWeekOffset(weekOffset - 1)}
          className="btn p-2"
          aria-label="Previous week"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-medium text-gray-700">{formatWeekLabel(weekOffset)}</span>
        <button
          onClick={() => setWeekOffset(Math.min(0, weekOffset + 1))}
          className="btn p-2"
          disabled={weekOffset === 0}
          aria-label="Next week"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="metric-card">
          <p className="label">Spent</p>
          <p className="text-xl font-semibold text-red-600">{formatMoney(totalSpent)}</p>
          <p className="text-xs text-gray-400 mt-0.5">of {formatMoney(totalBudget)} budgeted</p>
        </div>
        <div className="metric-card">
          <p className="label">Income</p>
          <p className="text-xl font-semibold text-emerald-600">{formatMoney(effectiveIncome)}</p>
          <p className="text-xs text-gray-400 mt-0.5">this week</p>
        </div>
        <div className="metric-card">
          <p className="label">Net</p>
          <p className={`text-xl font-semibold flex items-center gap-1 ${net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {net > 0 ? <TrendingUp size={16} /> : net < 0 ? <TrendingDown size={16} /> : <Minus size={16} />}
            {formatMoney(Math.abs(net))}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{net >= 0 ? 'surplus' : 'deficit'}</p>
        </div>
      </div>

      {/* Overall budget bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Weekly budget</span>
          <span className="text-sm text-gray-500">{budgetUsedPct}% used</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${budgetUsedPct > 90 ? 'bg-red-500' : budgetUsedPct > 70 ? 'bg-amber-500' : 'bg-brand-500'}`}
            style={{ width: `${budgetUsedPct}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-400">
          <span>{formatMoney(totalSpent)} spent</span>
          <span>{formatMoney(Math.max(0, totalBudget - totalSpent))} remaining</span>
        </div>
      </div>

      {/* Category breakdown */}
      {state.categories.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-gray-700">By category</span>
            <div className="flex gap-1">
              <button onClick={() => setChartMode('progress')} className={`btn py-1 px-2 text-xs ${chartMode === 'progress' ? 'bg-gray-100' : ''}`}>Bars</button>
              <button onClick={() => setChartMode('bar')} className={`btn py-1 px-2 text-xs ${chartMode === 'bar' ? 'bg-gray-100' : ''}`}>Chart</button>
            </div>
          </div>

          {chartMode === 'progress' ? (
            <div className="space-y-3">
              {catData.map(cat => {
                const pct = cat.weeklyBudget > 0 ? Math.min(100, Math.round(cat.spent / cat.weeklyBudget * 100)) : 0
                const over = cat.spent > cat.weeklyBudget && cat.weeklyBudget > 0
                return (
                  <div key={cat.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{cat.name}</span>
                      <span className={over ? 'text-red-600 font-medium' : 'text-gray-500'}>
                        {formatMoney(cat.spent)} / {formatMoney(cat.weeklyBudget)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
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
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={90} />
                  <Tooltip formatter={(v: number) => formatMoney(v)} />
                  <Bar dataKey="spent" radius={[0, 4, 4, 0]}>
                    {catData.map(cat => <Cell key={cat.id} fill={cat.color} />)}
                  </Bar>
                  <Bar dataKey="weeklyBudget" radius={[0, 4, 4, 0]} fill="#e5e7eb" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Recent transactions */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 mb-3">Recent this week</p>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No transactions this week yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recent.map(tx => {
              const cat = state.categories.find(c => c.id === tx.categoryId)
              return (
                <li key={tx.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm text-gray-800">{tx.description}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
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
