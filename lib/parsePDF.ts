import { format } from 'date-fns'

type ParsedTx = {
  date: string
  description: string
  amount: number
  type: 'expense' | 'income'
}

// MM/DD, MM/DD/YY, or MM/DD/YYYY at the start of a line
const DATE_RE = /^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+/
// Dollar amount (possibly negative) at the end of a line, e.g. -1,234.56 or 1,234.56
const AMOUNT_RE = /(-?\$?[\d,]+\.\d{2})\s*$/

function parseDate(str: string): string | null {
  const parts = str.split('/')
  if (parts.length < 2) return null
  const month = parts[0].padStart(2, '0')
  const day = parts[1].padStart(2, '0')
  const year = parts[2]
    ? parts[2].length === 2 ? `20${parts[2]}` : parts[2]
    : new Date().getFullYear().toString()
  const d = new Date(`${year}-${month}-${day}`)
  if (isNaN(d.getTime())) return null
  return format(d, 'yyyy-MM-dd')
}

export async function parsePDFTransactions(file: File): Promise<ParsedTx[]> {
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise

  // Extract lines grouped by y-coordinate across all pages
  const lines: string[] = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()

    const byY = new Map<number, string[]>()
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue
      const y = Math.round((item as { transform: number[] }).transform[5])
      const row = byY.get(y) ?? []
      row.push(item.str)
      byY.set(y, row)
    }

    // Sort top-to-bottom (higher y = higher on page in PDF coords)
    const sorted = Array.from(byY.entries()).sort((a, b) => b[0] - a[0])
    for (const [, parts] of sorted) {
      lines.push(parts.join(' ').trim())
    }
  }

  const results: ParsedTx[] = []
  for (const line of lines) {
    const dateMatch = line.match(DATE_RE)
    if (!dateMatch) continue

    const amountMatch = line.match(AMOUNT_RE)
    if (!amountMatch) continue

    const date = parseDate(dateMatch[1])
    if (!date) continue

    const rawAmount = parseFloat(amountMatch[1].replace(/[$,]/g, ''))
    if (isNaN(rawAmount) || rawAmount === 0) continue

    // Extract description: everything between the (optional second date) and the amount
    const afterFirstDate = line.slice(dateMatch[0].length)
    const beforeAmount = afterFirstDate.slice(0, afterFirstDate.lastIndexOf(amountMatch[1])).trim()
    // Chase credit cards show a second posting date — strip it
    const description = beforeAmount.replace(DATE_RE, '').trim()
    if (!description) continue

    // In bank statements: negative = credit/income, positive = debit/expense
    results.push({
      date,
      description,
      amount: Math.abs(rawAmount),
      type: rawAmount < 0 ? 'income' : 'expense',
    })
  }

  return results
}
