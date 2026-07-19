# Expense Splitter

A group expense-splitting app — create groups, split bills, track settlements, browse expense history, and get notified about activity.

## Stack

- React + Vite
- React Router
- Tailwind CSS + shadcn/ui (Radix primitives)
- lucide-react icons
- Persisted to `localStorage` (swap `src/context/AppContext.jsx` for a real API later)

## Folder structure

```
src/
  component/
    admin/        # dashboard, groups, history, settle, navbar, footer, dialogs
    Login/        # login.jsx
    Signup/        # signup.jsx
    ui/           # shadcn primitives (button, card, dialog, select, ...)
  context/
    AppContext.jsx  # groups, expenses, settlements, notifications state
  lib/
    utils.js       # cn() helper
    format.js      # currency/date formatting, debt simplification
    constants.js   # category list, emoji choices
  App.jsx          # routes
  main.jsx         # entry point
```

## Core features

- **Group creation** — `/groups`, create a group with members and an icon
- **Bill splitting** — "Add expense" dialog, pick payer + who to split among
- **Settlement tracking** — `/settle`, simplified debt suggestions + history of payments
- **Expense history** — `/history`, searchable and filterable by category
- **Notifications** — bell icon in the navbar, logs expense/settlement/group activity

## Run it

```bash
npm install
npm run dev
```

Log in with any email/password (this is a demo auth flow — no backend yet).
