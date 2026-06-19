'use client'

import { useState, useRef } from 'react'
import { Plus, Upload, Trash2, AlertCircle } from 'lucide-react'
import { useApp } from '@/lib/context'
import { formatMoney, parseCSVRow } from '@/lib/utils'
import { parsePDFTransactions } from '@/lib/parsePDF'
import { format, parseISO } from 'date-fns'
import Papa from 'papaparse'

export default function Transactions() {
  const { state, addTransaction, deleteTransaction, importTransactions } = useApp()
  const [form, setForm] = useState({
    description: '',
    amount: '',
    categoryId: state.categories[0]?.id ?? '',
    type: 'expense' as 'expense' | 'income',
    date: format(new Date(), 'yyyy-MM-dd'),
  })
  const [importMsg, setImportMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const sorted = [...state.transactions].sort(
    (a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()
  )

  function handleAdd() {
    const amount = parseFloat(form.amount)
    if (!form.description.trim() || isNaN(amount) || amount <= 0 || !form.date) return
    addTransaction({
      description: form.description.trim(),
      amount,
      categoryId: form.categoryId || (state.categories[0]?.id ?? ''),
      type: form.type,
      date: form.date,
    })
    setForm(f => ({ ...f, description: '', amount: '' }))
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const defaultCat = state.categories[0]?.id ?? ''

    if (file.name.toLowerCase().endsWith('.pdf')) {
      try {
        const parsed = await parsePDFTransactions(file)
        if (parsed.length === 0) {
          setImportMsg({ text: 'No transactions found in the PDF. Make sure it is a bank statement.', ok: false })
        } else {
          const count = importTransactions(parsed as any, defaultCat)
          setImportMsg({ text: `Imported ${count} transactions from PDF. Review categories below.`, ok: true })
        }
      } catch {
        setImportMsg({ text: 'Could not read the PDF. Make sure it is a text-based bank statement (not a scanned image).', ok: false })
      }
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const rows = results.data as Record<string, string>[]
          const parsed = rows.map(parseCSVRow).filter(Boolean) as ReturnType<typeof parseCSVRow>[]
          const count = importTransactions(parsed as any, defaultCat)
          setImportMsg({ text: `Imported ${count} transactions. Review categories below.`, ok: true })
          if (fileRef.current) fileRef.current.value = ''
        },
        error: () => {
          setImportMsg({ text: 'Could not parse the CSV file. Check the format and try again.', ok: false })
        },
      })
    }

    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      {/* Add transaction */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-3">Add transaction</p>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <input
            className="input col-span-2"
            placeholder="Description"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <input
            className="input"
            placeholder="Amount"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
          />
          <input
            className="input"
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
          />
          <select
            className="input"
            value={form.categoryId}
            onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
          >
            {state.categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="input"
            value={form.type}
            onChange={e => setForm(f => ({ ...f, type: e.target.value as 'expense' | 'income' }))}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <button className="btn-primary w-full" onClick={handleAdd}>
          <Plus size={15} /> Add transaction
        </button>
      </div>

      {/* CSV / PDF import */}
      <div className="card">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Import from CSV or PDF</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">
          Supports <strong>CSV</strong> (columns: date, description, amount, type) and <strong>PDF</strong> bank statements.
          New transactions go to your first category — re-categorize after import.
        </p>
        {importMsg && (
          <div className={`flex items-start gap-2 text-xs rounded-lg p-3 mb-3 ${importMsg.ok ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-300'}`}>
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            {importMsg.text}
          </div>
        )}
        <input ref={fileRef} type="file" accept=".csv,.pdf" onChange={handleFile} className="hidden" id="csv-upload" />
        <label htmlFor="csv-upload" className="btn w-full justify-center cursor-pointer">
          <Upload size={15} /> Choose CSV or PDF file
        </label>
      </div>

      {/* All transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">All transactions</p>
          <span className="text-xs text-gray-400 dark:text-gray-500">{sorted.length} total</span>
        </div>
        {sorted.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">No transactions yet. Add one above or import a CSV.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {sorted.map(tx => {
              const cat = state.categories.find(c => c.id === tx.categoryId)
              return (
                <li key={tx.id} className="flex items-center justify-between py-2.5 group">
                  <div>
                    <p className="text-sm text-gray-800 dark:text-gray-100">{tx.description}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                      {cat?.name ?? 'Uncategorized'} · {format(parseISO(tx.date), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${tx.type === 'expense' ? 'text-red-600' : 'text-emerald-600'}`}>
                      {tx.type === 'expense' ? '-' : '+'}{formatMoney(tx.amount)}
                    </span>
                    <button
                      onClick={() => deleteTransaction(tx.id)}
                      className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                      aria-label="Delete transaction"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
