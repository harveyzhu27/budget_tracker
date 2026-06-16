'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useApp } from '@/lib/context'
import { formatMoney, getTotalWeeklyBudget } from '@/lib/utils'

export default function Categories() {
  const { state, addCategory, deleteCategory, setWeeklyIncome } = useApp()
  const [name, setName] = useState('')
  const [budget, setBudget] = useState('')
  const [income, setIncome] = useState(state.weeklyIncome > 0 ? String(state.weeklyIncome) : '')

  function handleAdd() {
    const b = parseFloat(budget)
    if (!name.trim() || isNaN(b) || b < 0) return
    addCategory({ name: name.trim(), weeklyBudget: b })
    setName('')
    setBudget('')
  }

  function handleIncomeSave() {
    const v = parseFloat(income)
    setWeeklyIncome(isNaN(v) ? 0 : v)
  }

  const totalBudget = getTotalWeeklyBudget(state.categories)
  const surplus = state.weeklyIncome - totalBudget

  return (
    <div className="space-y-4">
      {/* Income */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 mb-3">Weekly income</p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <input
              className="input pl-7"
              type="number"
              placeholder="0"
              min="0"
              value={income}
              onChange={e => setIncome(e.target.value)}
              onBlur={handleIncomeSave}
              onKeyDown={e => e.key === 'Enter' && handleIncomeSave()}
            />
          </div>
          <button className="btn-primary px-4" onClick={handleIncomeSave}>Save</button>
        </div>
        {state.weeklyIncome > 0 && (
          <div className={`mt-3 text-xs rounded-lg px-3 py-2 ${surplus >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {surplus >= 0
              ? `${formatMoney(surplus)}/week available after budgeted categories — ${formatMoney(surplus * 52)}/year`
              : `Category budgets exceed income by ${formatMoney(Math.abs(surplus))}/week`}
          </div>
        )}
      </div>

      {/* Add category */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 mb-3">Add category</p>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="Category name"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <div className="relative w-36">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <input
              className="input pl-7"
              type="number"
              placeholder="Weekly $"
              min="0"
              value={budget}
              onChange={e => setBudget(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
            />
          </div>
          <button className="btn-primary" onClick={handleAdd} aria-label="Add category">
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Category list */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-700">Your categories</p>
          <span className="text-xs text-gray-400">Total: {formatMoney(totalBudget)}/wk</span>
        </div>
        {state.categories.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No categories yet. Add one above.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {state.categories.map(cat => (
              <li key={cat.id} className="flex items-center gap-3 py-3 group">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ background: cat.color }} />
                <span className="flex-1 text-sm text-gray-800">{cat.name}</span>
                <span className="text-sm text-gray-500">{formatMoney(cat.weeklyBudget)}/wk</span>
                <button
                  onClick={() => deleteCategory(cat.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 ml-1"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
