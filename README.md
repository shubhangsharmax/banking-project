# Bankers Banking System v2.0

A modern full-stack banking application built with **React + Vite + Tailwind** (frontend) and **Node.js + Express + MySQL** (backend), upgraded from the original Flask + MySQL application while preserving all existing data.

---

## 📦 Stack

| Layer          | Technology                                              |
|----------------|---------------------------------------------------------|
| Frontend       | React 18.3, Vite 6, React Router 6, Axios, Lucide React |
| Styling        | Tailwind CSS 3.4, @fontsource-variable (Inter, Manrope) |
| Charts         | Recharts 3.11                                           |
| Backend        | Node.js 26, Express 4.21                                |
| Database       | MySQL 8 (mysql2 driver)                                 |
| Auth           | JWT in httpOnly cookie, bcrypt 6, legacy Werkzeug compatibility |
| Money          | decimal.js (DECIMAL-safe arithmetic)                    |
| Statements     | PDFKit (PDF), custom CSV generator                      |
| Dev tooling    | ESLint (via Vite), concurrently                         |

---

## 🗂 Project Structure

```
banking-system/
├── backend/                      # Express API
│   ├── src/
│   │   ├── app.js               # Express app, routes, static serving
│   │   ├── server.js            # Server startup, graceful shutdown
│   │   ├── config/
│   │   │   ├── database.js      # MySQL pool, withTransaction helper
│   │   │   └── env.js           # Environment config (Zod-validated)
│   │   ├── controllers/         # Request handlers
│   │   ├── middleware/          # auth, error, rateLimit, validate
│   │   ├── routes/              # Route modules
│   │   ├── services/            # Business logic (auth, transactions, dashboard, etc.)
│   │   ├── utils/               # password (Werkzeug + bcrypt), jwt, money, reference, http
│   │   ├── validators/          # Zod schemas
│   │   └── ...
│   ├── scripts/
│   │   ├── migrate.js           # Safe incremental schema migration
│   │   ├── backup.js            # SQL + JSON backup (no mysqldump required)
│   │   └── create-admin.js      # Create/promote admin user
│   ├── tests/
│   │   └── helpers/testDatabase.js  # Test DB with legacy hashes
│   ├── .env.example             # Template for local configuration
│   └── package.json
├── frontend/                    # React + Vite SPA
│   ├── src/
│   │   ├── main.jsx             # App entry, providers
│   │   ├── App.jsx              # Routes, protected/admin routes
│   │   ├── index.css            # Tailwind + CSS variables (light/dark)
│   │   ├── components/          # UI components, layouts, charts, tables
│   │   ├── pages/               # Page components (Landing, Login, Dashboard, etc.)
│   │   ├── context/             # AuthContext, ThemeContext, ToastContext
│   │   ├── hooks/               # useDebounce, useClickOutside, useDocumentTitle
│   │   ├── lib/                 # api (axios), format, cn
│   │   └── ...
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.example             # Template for local configuration
│   └── package.json
├── package.json                 # Root scripts (dev, build, migrate, backup, create-admin)
├── backups/                     # Auto-generated SQL/JSON backups (gitignored)
├── .gitignore
└── README.md
```

---

## ✨ Features

### Authentication & Security
- **Registration / Login / Logout** with bcrypt-hashed passwords
- **Legacy Werkzeug hash compatibility** (scrypt & pbkdf2:sha256) – existing customers keep their passwords; hashes upgrade transparently after successful login
- **JWT in httpOnly cookie** (7-day expiry, Secure in prod, SameSite=Lax)
- **Rate limiting** on auth and financial endpoints
- **Helmet** security headers, CORS locked to frontend origin
- **Row-level locking** (`SELECT ... FOR UPDATE`) during deposits, withdrawals, transfers
- **Idempotency keys** prevent duplicate financial submissions
- **Token version** invalidates all sessions on password change

### Banking Operations
- **Deposit** – instant credit, notification created
- **Withdraw** – balance check, instant debit, notification
- **Transfer** – email lookup with live recipient validation, atomic dual-row update, notifications to both parties
- **Balance** – always stored as `DECIMAL(10,2)` in MySQL, handled as string in JS via `decimal.js`

### Transaction History
- **Paginated, filterable, sortable** table (type, status, date range, amount range, free-text search)
- **Unique reference IDs** (`TXN` + timestamp + random, e.g., `TXN202611270923417389D7DB`)
- **Monthly CSV / PDF statements** with filters applied
- **Detail modal** with reference copy button

### Dashboard & Insights
- **Real-time balance card** with formatted account number
- **Stat cards**: total deposits, withdrawals, monthly income/expenses, savings rate
- **Income vs Expenses** (bar + line chart, 6 months)
- **Spending donut** (deposits/withdrawals/transfers in/out this month)
- **Quick actions**: Deposit, Withdraw, Transfer, History, Statement
- **Recent transactions** with click-to-detail

### Profile & Notifications
- **Editable profile** (name, phone, address, email with password confirmation)
- **Password change** with strength meter, invalidates other sessions
- **Notification center** (bell icon with unread badge, dropdown, full page)
- **Categories**: transaction, security, alert, account, system

### Admin Panel (role-based)
- **Bank-wide stats**: customers, balances, transaction volume
- **Customer management**: search, filter by status, freeze/reactivate (with notification)
- **Customer detail**: balance, transaction history, stats
- **Global transaction log** with filters

### UX / Polish
- **Light / Dark mode** (persisted, respects system preference)
- **Responsive**: collapsible sidebar (<1024px), mobile-first forms
- **Loading skeletons**, empty states, toast notifications
- **Confirmation modals** before every financial operation
- **Modern fintech UI**: deep navy/royal blue, subtle gradients, Inter/Manrope variable fonts, rounded-2xl cards, consistent 8px spacing

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 20+** (tested on 26.13.1)
- **MySQL 8** running locally or remotely
- **npm 10+**

### Database Setup
1. Create the database:
   ```sql
   CREATE DATABASE banking_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. The original Flask app's schema should already exist. If starting fresh, run the original `db/schema.sql` or equivalent to create `customers` and `transactions` tables with the legacy columns.

### Environment Configuration
```bash
# backend/.env  (create from backend/.env.example if needed)
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=banking_system

JWT_SECRET=generate-a-secure-random-string-at-least-32-chars
JWT_EXPIRES_IN=7d
COOKIE_NAME=bankers_token

CLIENT_ORIGIN=http://localhost:5173
WELCOME_BONUS=10000.00
BCRYPT_ROUNDS=12
```

### Install & Run
```bash
# From repo root
npm run install:all   # installs root, backend, and frontend deps

# Run database migration (safe, idempotent, preserves all data)
npm run migrate

# Create an admin user (optional)
npm run create-admin -- admin@example.com "StrongPass123" "Bank Admin"

# Start both servers concurrently (API on :5000, Vite on :5173)
npm run dev
```

Open **http://localhost:5173** – the React app proxies `/api/*` to the Express server.

### Production Build
```bash
npm run build         # builds frontend to frontend/dist/
npm start             # runs backend (serves React build at /)
```

---

## 🔐 Default Test Accounts (on test DB only)

The test database (`banking_system_test`) is seeded with known accounts:

| Email | Password | Hash Type |
|-------|----------|-----------|
| `alice@test.local` | `Test@1234` | scrypt (Werkzeug) |
| `bob@test.local`   | `Test@1234` | pbkdf2:sha256 (Werkzeug) |
| `admin@test.local` | `Admin@1234` | bcrypt |

> **Production database** contains the original 7 customers with their legacy hashes. Their passwords are whatever they were in the Flask app; the system will verify them and upgrade to bcrypt on first successful login.

---

## 📡 API Endpoints

### Public
- `GET /api/health` – service health
- `GET /api/config` – welcome bonus, environment info

### Auth
- `POST /api/auth/register` – `{name, email, password}` → creates account, welcome deposit
- `POST /api/auth/login` – `{email, password}` → sets httpOnly cookie
- `POST /api/auth/logout` – clears cookie
- `GET /api/auth/me` – current user (requires cookie)

### Dashboard
- `GET /api/dashboard` – user, stats, monthly[], breakdown{}, recentTransactions[]

### Transactions
- `GET /api/transactions` – paginated, filtered list
- `GET /api/transactions/:id` – single transaction detail
- `GET /api/transactions/export?format=csv|pdf&...filters` – statement download
- `GET /api/transactions/recipient/lookup?email=` – live recipient validation
- `POST /api/transactions/deposit` – `{amount, description?, idempotencyKey?}`
- `POST /api/transactions/withdraw` – `{amount, description?, idempotencyKey?}`
- `POST /api/transactions/transfer` – `{receiverEmail, amount, description?, idempotencyKey?}`

### Profile
- `GET /api/profile` – user + stats
- `PUT /api/profile` – `{name, phone, address, email?, currentPassword?}`
- `PUT /api/profile/password` – `{currentPassword, newPassword, confirmPassword}`

### Notifications
- `GET /api/notifications?limit=&unreadOnly=`
- `PATCH /api/notifications/:id/read`
- `POST /api/notifications/read-all`

### Admin (requires `role: admin`)
- `GET /api/admin/stats` – bank-wide overview
- `GET /api/admin/customers` – paginated, searchable
- `GET /api/admin/customers/:id` – detail + recent transactions
- `PATCH /api/admin/customers/:id/status` – `{status: 'active'|'frozen'}`
- `GET /api/admin/transactions` – global transaction log

---

## 🛡 Schema Changes (Migration)

The migration (`npm run migrate`) is **safe, incremental, and idempotent**. It never drops tables or resets data.

### `customers` – added columns
| Column | Type | Default / Notes |
|--------|------|-----------------|
| `phone` | `VARCHAR(20)` | NULL |
| `address` | `VARCHAR(255)` | NULL |
| `account_number` | `VARCHAR(20)` | `BNK` + zero-padded ID, unique index |
| `role` | `ENUM('customer','admin')` | `'customer'` |
| `status` | `ENUM('active','frozen')` | `'active'`, index |
| `created_at` | `TIMESTAMP` | `CURRENT_TIMESTAMP` |
| `updated_at` | `TIMESTAMP` | `CURRENT_TIMESTAMP ON UPDATE` |
| `last_login_at` | `TIMESTAMP` | NULL |
| `token_version` | `INT` | `0` (increments on password change) |

### `transactions` – added columns
| Column | Type | Notes |
|--------|------|-------|
| `reference_id` | `VARCHAR(32)` | `TXN...`, unique index |
| `type` | `ENUM('deposit','withdrawal','transfer')` | backfilled from amount sign |
| `status` | `ENUM('completed','failed','pending')` | `'completed'` |
| `description` | `VARCHAR(255)` | NULL |
| `balance_after` | `DECIMAL(10,2)` | snapshot after transaction |
| `idempotency_key` | `VARCHAR(64)` | unique index, prevents duplicates |

### New table: `notifications`
| Column | Type |
|--------|------|
| `id` | `BIGINT PK` |
| `customer_id` | `INT FK → customers.id` |
| `title` | `VARCHAR(120)` |
| `message` | `TEXT` |
| `category` | `ENUM('transaction','security','alert','account','system')` |
| `is_read` | `TINYINT(1)` default 0 |
| `created_at` | `TIMESTAMP` |

### Indexes added
- `uniq_customer_account` (account_number)
- `idx_customers_status`
- `uniq_txn_reference` (reference_id)
- `uniq_txn_idempotency` (idempotency_key)
- `idx_txn_type_time` (type, timestamp)
- `idx_txn_status` (status)

---

## 📝 Commands Reference

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install all dependencies (root, backend, frontend) |
| `npm run dev` | Start both servers concurrently (API :5000, Vite :5173) |
| `npm run build` | Build frontend for production (`frontend/dist/`) |
| `npm start` | Run backend only (serves built frontend) |
| `npm run migrate` | Run safe schema migration on `DB_NAME` |
| `npm run backup` | Create timestamped SQL + JSON backup in `backups/` |
| `npm run create-admin -- <email> <password> [name]` | Create or promote admin |
| `npm test` | Run backend tests (uses `banking_system_test` DB) |

---

## 🧪 Testing

```bash
# Uses isolated test DB (banking_system_test), recreates schema + seeds legacy hashes
npm test
```

Test helpers (`backend/tests/helpers/testDatabase.js`) create users with known scrypt/pbkdf2/bcrypt hashes and run the migration before tests.

---

## 🗃 Backup & Restore

```bash
# Backup (creates both .sql and .json in backups/)
npm run backup

# Restore from SQL (example)
mysql -u root -p banking_system < backups/banking_system-20261127-093835.sql
```

The Node-based backup script (`scripts/backup.js`) works without `mysqldump`.

---

## 🧑‍💻 Architecture Notes (Interview-Ready)

| Concern | Approach |
|---------|----------|
| **Auth** | JWT in httpOnly cookie, bcrypt, legacy hash upgrade on login, token version for forced logout |
| **Money** | MySQL `DECIMAL(10,2)`; JS uses `decimal.js` (strings only, no float) |
| **Concurrency** | `SELECT ... FOR UPDATE` inside `withTransaction()` for deposits/withdrawals/transfers |
| **Idempotency** | Client-generated UUID v4 sent as `idempotencyKey`; unique index on `transactions.idempotency_key` |
| **Validation** | Zod schemas → `validate` middleware → 422 with field-level errors |
| **Error handling** | Central `errorHandler` maps `ApiError` subclasses to consistent JSON `{success, error: {code, message, details?}}` |
| **Frontend state** | React Context (Auth, Theme, Toast), `useSearchParams` for filter URLs, `axios` interceptors for 401 redirect |
| **Styling** | Tailwind with CSS variables for light/dark, `@layer components` for reusable classes (`card`, `btn`, `input`, etc.) |
| **Charts** | Recharts `ComposedChart` (bars + line), `PieChart` (donut), `BarChart` – all fed from `/api/dashboard` monthly data |
| **Statements** | PDFKit for PDF (table, footer, page numbers), CSV with BOM for Excel compatibility |
| **Deployment** | Single Node process serves both API and static React build; Vite proxy in dev only |

---

## ⚠️ Known Limitations / Future Work

- **No 2FA** – JWT cookie only; could add TOTP via `otplib`
- **No audit log** – notifications cover user-facing events, but no immutable admin action log
- **No recurring payments / scheduled transfers**
- **Admin UI** – minimal; could add role management, transaction reversal
- **Email service** – notifications are in-app only; integrate SendGrid/Resend for email receipts
- **Tests** – backend has integration tests; frontend has no unit/E2E tests yet
- **Rate limiting** – in-memory (`express-rate-limit`); use Redis store for multi-instance
- **CORS** – locked to single origin; adjust for multi-domain deployments

---

## 📜 License

MIT – free to use, modify, and distribute.

---

## 🎉 Project Evolution

This application was originally a Flask + MySQL CLI banking system. It has been completely rewritten as a modern full-stack React + Express application while preserving all existing customer data, balances, transaction history, and password hashes through a safe, incremental database migration.

| Area | Original Implementation | Modern Implementation |
|------|------------------------|----------------------|
| **Frontend** | CLI / Jinja2 templates | React 18, Vite, Tailwind, Recharts, SPA routing |
| **Backend** | Flask, `mysql-connector-python` | Express 4, `mysql2`, ES modules |
| **Auth** | Flask-Login, Werkzeug hashes | JWT httpOnly cookie, bcrypt + legacy verification |
| **Money** | Python `Decimal` | `decimal.js` (JS strings), MySQL `DECIMAL` |
| **Transactions** | Basic CRUD | Idempotent, row-locked, reference IDs, notifications |
| **Statements** | None | PDF + CSV with filters |
| **Charts** | None | Income/expenses bar+line, spending donut, volume bars |
| **UI** | Basic Bootstrap | Dark/light, responsive, toasts, skeletons, modals |
| **Admin** | None | Stats, customer mgmt, global transactions |
| **Database** | Original 2 tables | +9 columns, +1 table, +6 indexes, **zero data loss** |
| **DevX** | `python main.py` | `npm run dev` (concurrent), hot reload, typed validation |

All original customers and transactions preserved. Migration verified on production database.

---

**Built for clarity, security, and interview explanations.** 🏦