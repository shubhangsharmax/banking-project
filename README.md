# Bankers — Modern Banking Application

A full-stack banking application built with React, Vite, Node.js, Express, and MySQL. Features account management, transaction processing, financial analytics, and an administrative dashboard.

---

## Overview

Bankers is a modern banking management system that provides customers with a secure, intuitive interface for managing their accounts, processing transactions, and viewing financial insights. The application includes a complete administrative panel for bank-wide oversight.

**Core capabilities:**
- Customer registration, authentication, and profile management
- Deposits, withdrawals, and peer-to-peer transfers
- Transaction history with search, filters, and PDF/CSV statements
- Real-time dashboard with balance overview and monthly analytics
- Admin panel for customer management and bank-wide reporting
- In-app notifications for all financial activity

---

## Core Features

### Customer Features
- **Secure authentication** — JWT in httpOnly cookies, bcrypt password hashing, rate-limited login
- **Account dashboard** — Balance, formatted account number, quick actions, recent activity
- **Money operations** — Deposit, withdraw, transfer with live recipient validation
- **Transaction history** — Paginated, sortable, filterable by type, status, date range, amount
- **Statements** — Monthly PDF and CSV exports with applied filters
- **Profile management** — Edit personal details, change password with strength meter
- **Notifications** — Bell icon with unread count, dropdown preview, full notification center

### Admin Features
- **Bank overview** — Total customers, balances, transaction volume, monthly trends
- **Customer management** — Search, filter by status, freeze/reactivate accounts
- **Customer detail** — Balance, transaction history, individual statistics
- **Global transaction log** — Filterable view of all transactions across the bank

### User Experience
- **Light/Dark mode** — Persisted preference, respects system setting
- **Responsive design** — Collapsible sidebar, mobile-first forms
- **Loading states** — Skeletons, empty states, toast notifications
- **Confirmation dialogs** — Required before every financial operation
- **Modern fintech UI** — Navy/royal blue theme, Inter/Manrope variable fonts, consistent spacing

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite 6, React Router 6, Axios, Lucide React |
| **Styling** | Tailwind CSS 3.4, @fontsource-variable (Inter, Manrope) |
| **Charts** | Recharts 3.11 |
| **Backend** | Node.js 20+, Express 4.21 |
| **Database** | MySQL 8 (mysql2 driver) |
| **Auth** | JWT in httpOnly cookie, bcrypt 6 |
| **Money** | decimal.js (DECIMAL-safe arithmetic) |
| **Statements** | PDFKit (PDF), custom CSV generator |
| **Validation** | Zod schemas |
| **Dev tooling** | ESLint (via Vite), concurrently |

---

## Application Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Frontend (Vite)                    │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │  Dashboard  │ │Transactions │ │  Operations │              │
│  │  (Charts)   │ │ (Filters)   │ │(Dep/Wth/Trf)│              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │  Profile    │ │Notifications│ │   Admin     │              │
│  │  Settings   │ │  (Bell)     │ │  (Role)     │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└──────────────────────────┬────────────────────────────────────┘
                           │ HTTPS /api/* (proxied in dev)
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Express Backend (Node.js)                   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │    Auth     │ │Transactions │ │  Profile    │              │
│  │  (JWT/BCRYPT)│ │  (ACID)     │ │  (Settings) │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │Dashboard    │ │Notifications│ │    Admin    │              │
│  │ Analytics   │ │  (In-app)   │ │  (Role)     │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└──────────────────────────┬────────────────────────────────────┘
                           │ MySQL Connection Pool
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                         MySQL Database                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │  customers  │ │transactions │ │notifications│              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Frontend Functionality

### Pages
| Route | Purpose |
|-------|---------|
| `/` | Landing page with feature overview |
| `/login` | Customer sign-in |
| `/register` | New account creation with welcome deposit |
| `/dashboard` | Balance, stats, charts, recent transactions |
| `/transactions` | Filterable history with PDF/CSV export |
| `/deposit` | Add funds with quick-amount buttons |
| `/withdraw` | Remove funds with balance validation |
| `/transfer` | Send money via recipient email lookup |
| `/profile` | Edit details, change password |
| `/notifications` | Full notification center |
| `/admin` | Admin-only bank oversight |

### State Management
- **AuthContext** — User session, login/register/logout, token refresh
- **ThemeContext** — Light/dark mode with localStorage persistence
- **ToastContext** — Global notification system (success, error, info)

### API Integration
- Axios instance with httpOnly cookie support
- Automatic 401 handling with redirect to login
- Request/response interceptors for error normalization

---

## Backend Functionality

### Module Structure
```
backend/src/
├── app.js                 # Express app, routes, static serving
├── server.js              # Startup, graceful shutdown
├── config/
│   ├── database.js        # MySQL pool, withTransaction helper
│   └── env.js             # Zod-validated environment config
├── controllers/           # Request handlers (7 modules)
├── middleware/
│   ├── auth.js            # JWT verification, role checks
│   ├── error.js           # Centralized error handling
│   ├── rateLimit.js       # Auth/financial endpoint limits
│   └── validate.js        # Zod schema validation
├── routes/                # Route modules (7 modules)
├── services/              # Business logic (7 modules)
├── utils/
│   ├── password.js        # bcrypt + legacy hash verification
│   ├── jwt.js             # Token sign/verify, cookie helpers
│   ├── money.js           # decimal.js wrappers
│   ├── reference.js       # TXN reference ID generation
│   └── transaction.js     # SQL column mapping
└── validators/schemas.js  # Zod schemas for all inputs
```

### Key Services
- **AuthService** — Registration, login, legacy hash verification, token versioning
- **TransactionService** — Deposits, withdrawals, transfers with row-level locking
- **DashboardService** — Stats, monthly analytics, spending breakdown
- **StatementService** — PDFKit PDF generation, CSV export
- **NotificationService** — In-app notifications with categories
- **AdminService** — Bank-wide stats, customer management, global transactions

---

## Database Design

### Tables

**customers**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PK, AUTO_INCREMENT |
| name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(100) | UNIQUE, NOT NULL |
| password | VARCHAR(255) | NOT NULL (bcrypt) |
| balance | DECIMAL(10,2) | DEFAULT 0.00 |
| phone | VARCHAR(20) | NULL |
| address | VARCHAR(255) | NULL |
| account_number | VARCHAR(20) | UNIQUE (BNK + zero-padded ID) |
| role | ENUM | 'customer'/'admin', DEFAULT 'customer' |
| status | ENUM | 'active'/'frozen', DEFAULT 'active' |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE |
| last_login_at | TIMESTAMP | NULL |
| token_version | INT | DEFAULT 0 |

**transactions**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PK, AUTO_INCREMENT |
| sender_id | INT | FK → customers.id |
| receiver_id | INT | FK → customers.id |
| amount | DECIMAL(10,2) | NOT NULL |
| reference_id | VARCHAR(32) | UNIQUE (TXN + timestamp + random) |
| type | ENUM | 'deposit'/'withdrawal'/'transfer' |
| status | ENUM | 'completed'/'failed'/'pending' |
| description | VARCHAR(255) | NULL |
| balance_after | DECIMAL(10,2) | NULL |
| idempotency_key | VARCHAR(64) | UNIQUE, NULL |
| timestamp | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**notifications**
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT | PK, AUTO_INCREMENT |
| customer_id | INT | FK → customers.id, CASCADE |
| title | VARCHAR(120) | NOT NULL |
| message | VARCHAR(500) | NOT NULL |
| category | ENUM | 'transaction'/'security'/'alert'/'account'/'system' |
| is_read | TINYINT(1) | DEFAULT 0 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

### Key Indexes
- `uniq_customer_account` — account_number
- `idx_customers_status` — status
- `uniq_txn_reference` — reference_id
- `uniq_txn_idempotency` — idempotency_key
- `idx_txn_type_time` — (type, timestamp)
- `idx_txn_status` — status
- `idx_notifications_customer` — (customer_id, is_read, created_at)

---

## Authentication and Authorization

### Authentication Flow
1. **Register** — Creates customer record, welcome deposit transaction, notification
2. **Login** — Verifies bcrypt (or legacy Werkzeug) hash, sets httpOnly JWT cookie, updates last_login_at
3. **Session** — JWT in httpOnly cookie (7-day expiry, Secure in prod, SameSite=Lax)
4. **Token version** — Incremented on password change, invalidates all sessions
5. **Logout** — Clears cookie

### Password Security
- **bcrypt** with configurable rounds (default 12)
- **Legacy hash verification** — Supports scrypt and pbkdf2:sha256 from previous implementations; upgrades to bcrypt on successful login
- **Strength meter** — Client-side visual feedback during registration/password change

### Authorization
- **requireAuth** middleware — Validates JWT, attaches user to request
- **requireAdmin** middleware — Checks `role === 'admin'`
- **Ownership checks** — All financial operations verify account ownership

---

## Transaction Processing

### Deposit
```
1. Validate amount (decimal.js, min 0.01, max 99999999.99)
2. Check idempotency key (prevents duplicate submissions)
3. SELECT ... FOR UPDATE on customer row
4. Verify account status = 'active'
5. Calculate new balance (decimal.js addition)
4. UPDATE customer balance
5. INSERT transaction (type='deposit', balance_after=newBalance)
6. Create notification
7. Return transaction with reference ID
```

### Withdrawal
```
1. Validate amount and idempotency key
2. SELECT ... FOR UPDATE on customer row
3. Verify account status = 'active'
4. Check sufficient funds (decimal.js comparison)
5. Calculate new balance (decimal.js subtraction)
6. UPDATE customer balance
7. INSERT transaction (type='withdrawal', amount negative, balance_after)
8. Create notification
9. Return transaction
```

### Transfer
```
1. Validate amount, idempotency key, recipient email
2. Lookup recipient (must exist, be active, not self)
3. Lock both accounts in deterministic order (by ID)
4. Verify both accounts active
5. Check sender sufficient funds
6. UPDATE sender balance (subtraction)
7. UPDATE receiver balance (addition)
8. INSERT transaction (type='transfer', sender balance_after)
9. Create notification for sender
10. Create notification for receiver
11. Return transaction with recipient details
```

### Idempotency
- Client generates UUID v4 per operation
- Unique index on `transactions.idempotency_key`
- Duplicate submissions return original transaction with `duplicate: true`

---

## API Documentation

### Public
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Service health check |
| GET | `/api/config` | Welcome bonus, environment info |

### Authentication
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | `{name, email, password}` | Create account, welcome deposit |
| POST | `/api/auth/login` | `{email, password}` | Set httpOnly cookie |
| POST | `/api/auth/logout` | — | Clear cookie |
| GET | `/api/auth/me` | — | Current user (requires cookie) |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | User, stats, monthly[], breakdown{}, recentTransactions[] |

### Transactions
| Method | Endpoint | Query/Body | Description |
|--------|----------|------------|-------------|
| GET | `/api/transactions` | `?page=&limit=&sort=&type=&status=&from=&to=&minAmount=&maxAmount=&search=` | Paginated, filtered list |
| GET | `/api/transactions/:id` | — | Single transaction detail |
| GET | `/api/transactions/export` | `?format=csv\|pdf&...filters` | Statement download |
| GET | `/api/transactions/recipient/lookup` | `?email=` | Live recipient validation |
| POST | `/api/transactions/deposit` | `{amount, description?, idempotencyKey?}` | Credit account |
| POST | `/api/transactions/withdraw` | `{amount, description?, idempotencyKey?}` | Debit account |
| POST | `/api/transactions/transfer` | `{receiverEmail, amount, description?, idempotencyKey?}` | Peer-to-peer |

### Profile
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/profile` | — | User + stats |
| PUT | `/api/profile` | `{name, phone, address, email?, currentPassword?}` | Update profile |
| PUT | `/api/profile/password` | `{currentPassword, newPassword, confirmPassword}` | Change password |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications?limit=&unreadOnly=` | List notifications |
| PATCH | `/api/notifications/:id/read` | Mark single as read |
| POST | `/api/notifications/read-all` | Mark all as read |

### Admin (requires `role: admin`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Bank-wide overview |
| GET | `/api/admin/customers?page=&limit=&search=&status=` | Paginated, searchable customers |
| GET | `/api/admin/customers/:id` | Customer detail + transactions |
| PATCH | `/api/admin/customers/:id/status` | `{status: 'active'|'frozen'}` Freeze/reactivate |
| GET | `/api/admin/transactions?...filters` | Global transaction log |

---

## Project Structure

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
│   │   ├── services/            # Business logic
│   │   ├── utils/               # password, jwt, money, reference, http
│   │   └── validators/          # Zod schemas
│   ├── scripts/
│   │   ├── migrate.js           # Safe incremental schema migration
│   │   ├── backup.js            # SQL + JSON backup (no mysqldump)
│   │   └── create-admin.js      # Create/promote admin user
│   ├── tests/
│   │   └── helpers/testDatabase.js  # Test DB with known hashes
│   ├── .env.example             # Template for local configuration
│   └── package.json
├── frontend/                    # React + Vite SPA
│   ├── src/
│   │   ├── main.jsx             # App entry, providers
│   │   ├── App.jsx              # Routes, protected/admin routes
│   │   ├── index.css            # Tailwind + CSS variables (light/dark)
│   │   ├── components/          # UI components, layouts, charts, tables
│   │   ├── pages/               # Page components
│   │   ├── context/             # AuthContext, ThemeContext, ToastContext
│   │   ├── hooks/               # useDebounce, useClickOutside, useDocumentTitle
│   │   └── lib/                 # api (axios), format, cn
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

## Installation and Setup

### Prerequisites
- **Node.js 20+** (tested on 22+)
- **MySQL 8** running locally or remotely
- **npm 10+**

### Database Setup
```sql
CREATE DATABASE banking_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The migration script creates all required tables and columns.

### Environment Configuration

**Backend** — Copy `backend/.env.example` to `backend/.env`:
```bash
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

**Frontend** — Copy `frontend/.env.example` to `frontend/.env`:
```bash
VITE_API_URL=/api
```

Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Install & Run
```bash
# From repo root
npm run install:all   # installs root, backend, and frontend deps

# Run database migration (safe, idempotent)
npm run migrate

# Create an admin user (optional)
npm run create-admin -- admin@example.com "StrongPass123" "Bank Admin"

# Start both servers concurrently (API on :5000, Vite on :5173)
npm run dev
```

Open **http://localhost:5173** — the React app proxies `/api/*` to the Express server.

### Production Build
```bash
npm run build         # builds frontend to frontend/dist/
npm start             # runs backend (serves React build at /)
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | `development` or `production` |
| `PORT` | No | `5000` | Backend port |
| `DB_HOST` | Yes | — | MySQL host |
| `DB_PORT` | No | `3306` | MySQL port |
| `DB_USER` | Yes | — | MySQL user |
| `DB_PASSWORD` | Yes | — | MySQL password |
| `DB_NAME` | Yes | — | Database name |
| `JWT_SECRET` | Yes (prod) | — | ≥32-char random string |
| `JWT_EXPIRES_IN` | No | `7d` | Cookie expiry |
| `COOKIE_NAME` | No | `bankers_token` | Cookie name |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | CORS origin |
| `WELCOME_BONUS` | No | `10000.00` | New account starting balance |
| `BCRYPT_ROUNDS` | No | `12` | bcrypt cost factor |

---

## Running the Application

### Development
```bash
npm run dev
# API: http://localhost:5000
# Frontend: http://localhost:5173 (proxies /api to :5000)
```

### Production
```bash
npm run build
npm start
# Serves both API and React build at http://localhost:5000
```

### Database Commands
```bash
npm run migrate      # Run safe schema migration
npm run backup       # Create timestamped SQL + JSON backup in backups/
npm run create-admin # Create or promote admin user
npm test             # Run backend tests (uses banking_system_test DB)
```

---

## Security Considerations

- **Authentication** — JWT in httpOnly cookie, not accessible to JavaScript
- **Passwords** — bcrypt with configurable rounds; legacy hashes verified and upgraded
- **Rate limiting** — Applied to auth and financial endpoints
- **CORS** — Locked to configured frontend origin
- **Helmet** — Security headers (CSP, HSTS, X-Frame-Options, etc.)
- **Input validation** — Zod schemas on all endpoints, 422 on invalid input
- **SQL injection prevention** — Parameterized queries via mysql2
- **Concurrency control** — `SELECT ... FOR UPDATE` for all balance changes
- **Idempotency** — Client-generated keys prevent duplicate transactions
- **Token versioning** — Password change invalidates all sessions

---

## Known Limitations

- **No 2FA** — Single-factor JWT authentication only
- **No audit log** — Notifications cover user events; no immutable admin action log
- **No recurring payments** — Scheduled transfers not implemented
- **Admin UI** — Minimal; role management and transaction reversal not available
- **Email service** — Notifications are in-app only; no email delivery
- **Tests** — Backend integration tests exist; frontend has no unit/E2E tests
- **Rate limiting** — In-memory store; Redis required for multi-instance deployment
- **CORS** — Single origin; adjust for multi-domain deployments

---

## Future Enhancements

- Two-factor authentication (TOTP via `otplib`)
- Email notifications (SendGrid/Resend integration)
- Recurring/scheduled transfers
- Transaction reversal and dispute handling
- Comprehensive audit logging
- Redis-backed rate limiting for horizontal scaling
- Frontend unit and E2E tests (Vitest, Playwright)
- Multi-currency support
- API versioning

---

## License

MIT — free to use, modify, and distribute.