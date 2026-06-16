# Budget Tracker

A personal weekly budget planner built with Next.js. Track spending across accounts, set category budgets, and plan savings goals with timeline projections.

## Features

- **Dashboard** — weekly spend vs. budget, category breakdown, net position
- **Transactions** — add manually or import from bank CSV exports
- **Categories** — custom spending categories with weekly budgets
- **Savings** — goals with projected completion dates based on your surplus

All data is stored in your browser (localStorage). Nothing is sent to a server.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel (recommended)

1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and click **Add New Project**
3. Import your GitHub repo
4. Click **Deploy** — no configuration needed, Next.js is auto-detected

Your app will be live at `https://your-project.vercel.app` in about 60 seconds.

## CSV import format

The importer accepts most bank CSV exports. It looks for these column names (case-insensitive):

| Column | Aliases |
|--------|---------|
| `date` | `Date`, `DATE` |
| `description` | `Description`, `memo`, `Memo` |
| `amount` | `Amount`, `debit`, `Debit` |
| `type` | `Type` (value: `income` or `expense`, defaults to `expense`) |

After importing, review transactions in the Transactions tab and re-categorize as needed (category editing coming soon).

## Project structure

```
app/
  layout.tsx       # Root layout, font, global styles
  page.tsx         # Tab shell
  globals.css      # Tailwind + component classes

components/
  Dashboard.tsx    # Weekly overview + charts
  Transactions.tsx # Add/import/delete transactions
  Categories.tsx   # Manage categories + set income
  Savings.tsx      # Goals + 12-month projection

lib/
  types.ts         # TypeScript interfaces + defaults
  utils.ts         # Calculation helpers
  context.tsx      # Global state + localStorage persistence
```
