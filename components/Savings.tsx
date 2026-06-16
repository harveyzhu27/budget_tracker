'use client'

import { useState } from 'react'
import { Plus, Trash2, CheckCircle2, Clock } from 'lucide-react'
import { useApp } from '@/lib/context'
import { formatMoney, getMonthlySurplus, getWeeklySurplus, getGoalETA, getTotalWeeklyBudget } from '@/lib/utils'
import { format } from 'date-fns'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid,
} from 'recharts'

export default function Savings() {
  const { state, addGoal, deleteGoal } = useApp()
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saved, setSaved] = useState('')

  const weeklySurplus = getWeeklySurplus(state)
  const monthlySurplus = getMonthlySurplus(state)

  function handleAdd() {
    const t = parseFloat(target)
    if (!name.trim() || isNaN(t) || t <= 0) return
    addGoal({ name: name.trim(), targetAmount: t, savedAmount: parseFloat(saved) || 0 })
    setName('')
    setTarget('')
    setSaved('')
  }

  // Build 12-month projection data
  const projectionData = Array.from({ length: 13 }, (_, i) => ({
    month: i === 0 ? 'Now' : format(new Date(new Date().setMonth(new Date().getMonth() + i)), 'MMM yy'),
    savings: Math.round(monthlySurplus * i),
  }))

  const noIncomeSet = state.weeklyIncome === 0

  return (
    <div className="space-y-4">
      {/* Projection summary */}
      {!noIncomeSet && (
        <div className="grid grid-cols-3 gap-3">
          <div className="metric-card">
            <p className="label">Weekly surplus</p>
            <p className={`text-xl font-semibold ${weeklySurplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {weeklySurplus >= 0 ? '+' : ''}{formatMoney(weeklySurplus)}
            </p>
          </div>
          <div className="metric-card">
            <p className="label">Monthly savings</p>
            <p className={`text-xl font-semibold ${monthlySurplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {monthlySurplus >= 0 ? '+' : ''}{formatMoney(monthlySurplus)}
            </p>
          </div>
          <div className="metric-card">
            <p className="label">Yearly savings</p>
            <p className={`text-xl font-semibold ${weeklySurplus * 52 >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {weeklySurplus * 52 >= 0 ? '+' : ''}{formatMoney(weeklySurplus * 52)}
            </p>
          </div>
        </div>
      )}

      {noIncomeSet && (
        <div className="card text-center py-6">
          <p className="text-sm text-gray-500">Set your weekly income in the <strong>Categories</strong> tab to see projections.</p>
        </div>
      )}

      {/* 12-month chart */}
      {!noIncomeSet && monthlySurplus !== 0 && (
        <div className="card">
          <p className="text-sm font-medium text-gray-700 mb-4">12-month savings projection</p>
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projectionData} margin={{ left: 0, right: 8, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} interval={2} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${Math.round(v / 1000)}k`} width={40} />
                <Tooltip formatter={(v: number) => formatMoney(v)} />
                <ReferenceLine y={0} stroke="#d1d5db" />
                <Line
                  type="monotone"
                  dataKey="savings"
                  stroke="#4f6ef7"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-400 mt-2">Based on {formatMoney(state.weeklyIncome)}/wk income minus {formatMoney(getTotalWeeklyBudget(state.categories))}/wk in budgeted categories.</p>
        </div>
      )}

      {/* Add goal */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 mb-3">Add savings goal</p>
        <div className="space-y-2">
          <input
            className="input"
            placeholder="Goal name (e.g. Emergency fund)"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                className="input pl-7"
                type="number"
                placeholder="Target amount"
                min="0"
                value={target}
                onChange={e => setTarget(e.target.value)}
              />
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                className="input pl-7"
                type="number"
                placeholder="Already saved"
                min="0"
                value={saved}
                onChange={e => setSaved(e.target.value)}
              />
            </div>
          </div>
          <button className="btn-primary w-full" onClick={handleAdd}>
            <Plus size={15} /> Add goal
          </button>
        </div>
      </div>

      {/* Goals list */}
      {state.goals.length > 0 && (
        <div className="space-y-3">
          {state.goals.map(goal => {
            const remaining = Math.max(0, goal.targetAmount - goal.savedAmount)
            const pct = goal.targetAmount > 0 ? Math.min(100, Math.round(goal.savedAmount / goal.targetAmount * 100)) : 0
            const done = remaining === 0
            const eta = !done ? getGoalETA(goal.targetAmount, goal.savedAmount, monthlySurplus) : null

            return (
              <div key={goal.id} className="card group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {done
                      ? <CheckCircle2 size={16} className="text-emerald-500" />
                      : <Clock size={16} className="text-gray-400" />}
                    <span className="text-sm font-medium text-gray-800">{goal.name}</span>
                  </div>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    aria-label="Delete goal"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, background: done ? '#10b981' : '#4f6ef7' }}
                  />
                </div>

                <div className="flex justify-between text-xs text-gray-500 mb-2">
                  <span>{formatMoney(goal.savedAmount)} saved</span>
                  <span>{pct}% · {formatMoney(goal.targetAmount)} goal</span>
                </div>

                {done ? (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">Goal reached!</p>
                ) : eta ? (
                  <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
                    At your current savings rate, you'll reach this in{' '}
                    <strong className="text-gray-800">{eta.months} month{eta.months !== 1 ? 's' : ''}</strong>
                    {' '}— around <strong className="text-gray-800">{format(eta.date, 'MMMM yyyy')}</strong>.
                    {' '}{formatMoney(remaining)} remaining.
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 bg-gray-50 rounded-lg px-3 py-2">
                    Set your income and category budgets to see an estimated date.
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
