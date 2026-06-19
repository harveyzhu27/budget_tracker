'use client'

import { useState } from 'react'
import { Plus, Trash2, Pencil, Check } from 'lucide-react'
import { useApp } from '@/lib/context'
import { formatMoney, getTotalWeeklyBudget, effectiveWeeklyIncome } from '@/lib/utils'

export default function Categories() {
  const { state, addCategory, updateCategory, deleteCategory, setWeeklyIncome, setPayFrequency } = useApp()
  const [name, setName] = useState('')
  const [budget, setBudget] = useState('')
  const [income, setIncome] = useState(state.weeklyIncome > 0 ? String(state.weeklyIncome) : '')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editBudget, setEditBudget] = useState('')

  function startEdit(id: string, current: number) {
    setEditingId(id)
    setEditBudget(String(current))
  }

  function commitEdit(id: string) {
    const v = parseFloat(editBudget)
    if (!isNaN(v) && v >= 0) updateCategory(id, { weeklyBudget: v })
    setEditingId(null)
  }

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
  const weeklyEff = effectiveWeeklyIncome(state)
  const surplus = weeklyEff - totalBudget
  const freq = state.payFrequency ?? 'weekly'
  const inputLabel = freq === 'biweekly' ? 'Biweekly paycheck' : 'Weekly income'

  return (
    <div className="space-y-4">
      {/* Income */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{inputLabel}</p>
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs font-medium">
            <button
              className={`px-3 py-1.5 transition-colors ${freq === 'weekly' ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              onClick={() => setPayFrequency('weekly')}
            >
              Weekly
            </button>
            <button
              className={`px-3 py-1.5 transition-colors ${freq === 'biweekly' ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              onClick={() => setPayFrequency('biweekly')}
            >
              Biweekly
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 text-sm">$</span>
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
          <>
            {freq === 'biweekly' && (
              <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{formatMoney(weeklyEff)}/week effective</p>
            )}
            <div className={`mt-2 text-xs rounded-lg px-3 py-2 ${surplus >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-300'}`}>
              {surplus >= 0
                ? `${formatMoney(surplus)}/week available after budgeted categories — ${formatMoney(surplus * 52)}/year`
                : `Category budgets exceed income by ${formatMoney(Math.abs(surplus))}/week`}
            </div>
          </>
        )}
      </div>

      {/* Add category */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-3">Add category</p>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="Category name"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <div className="relative w-36">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 text-sm">$</span>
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
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">Your categories</p>
          <span className="text-xs text-gray-400 dark:text-gray-500">Total: {formatMoney(totalBudget)}/wk</span>
        </div>
        {state.categories.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">No categories yet. Add one above.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {state.categories.map(cat => (
              <li key={cat.id} className="flex items-center gap-3 py-3 group">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ background: cat.color }} />
                <span className="flex-1 text-sm text-gray-800 dark:text-gray-100">{cat.name}</span>
                {editingId === cat.id ? (
                  <div className="flex items-center gap-1">
                    <div className="relative w-28">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 text-xs">$</span>
                      <input
                        className="input pl-5 py-1 text-sm"
                        type="number"
                        min="0"
                        autoFocus
                        value={editBudget}
                        onChange={e => setEditBudget(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') commitEdit(cat.id)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                      />
                    </div>
                    <button
                      onClick={() => commitEdit(cat.id)}
                      className="text-emerald-500 hover:text-emerald-600 transition-colors"
                      aria-label="Save"
                    >
                      <Check size={15} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => startEdit(cat.id, cat.weeklyBudget)}
                    className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 transition-colors group/budget"
                    aria-label={`Edit budget for ${cat.name}`}
                  >
                    {formatMoney(cat.weeklyBudget)}/wk
                    <Pencil size={11} className="opacity-0 group-hover/budget:opacity-100 transition-opacity" />
                  </button>
                )}
                <button
                  onClick={() => deleteCategory(cat.id)}
                  className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 ml-1"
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
