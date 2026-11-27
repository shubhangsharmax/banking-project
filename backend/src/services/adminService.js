import { pool, query } from '../config/database.js';
import { ApiError } from '../utils/http.js';
import { money } from '../utils/money.js';
import { mapTransaction, TRANSACTION_COLUMNS, TRANSACTION_JOIN } from '../utils/transaction.js';
import { notifySafely } from './notificationService.js';

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'short' });
}

function lastSixMonths() {
  const now = new Date();
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    months.push(monthKey(new Date(now.getFullYear(), now.getMonth() - offset, 1)));
  }
  return months;
}

function mapAdminTransaction(row) {
  return {
    id: Number(row.id),
    referenceId: row.reference_id,
    type: row.type || 'transfer',
    status: row.status || 'completed',
    amount: money(row.amount),
    date: row.timestamp,
    description: row.description || null,
    sender: {
      id: Number(row.sender_id),
      name: row.sender_name,
      email: row.sender_email,
      accountNumber: row.sender_account_number,
    },
    receiver: {
      id: Number(row.receiver_id),
      name: row.receiver_name,
      email: row.receiver_email,
      accountNumber: row.receiver_account_number,
    },
  };
}

export async function getAdminStats() {
  const customerRows = await query(
    `SELECT
       COUNT(*) AS total_customers,
       COALESCE(SUM(status = 'active'), 0) AS active_customers,
       COALESCE(SUM(status = 'frozen'), 0) AS frozen_customers,
       COALESCE(SUM(balance), 0) AS total_balance
     FROM customers`,
  );
  const customers = customerRows[0] || {};

  const txnRows = await query(
    `SELECT
       COUNT(*) AS total_transactions,
       COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS total_withdrawals,
       COALESCE(SUM(CASE WHEN type = 'transfer' THEN amount ELSE 0 END), 0) AS total_transfers,
       COALESCE(SUM(ABS(amount)), 0) AS total_volume
     FROM transactions`,
  );
  const txns = txnRows[0] || {};

  const months = lastSixMonths();
  const monthlyRows = await query(
    `SELECT
       DATE_FORMAT(timestamp, '%Y-%m') AS month,
       COUNT(*) AS transaction_count,
       COALESCE(SUM(ABS(amount)), 0) AS volume,
       COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) AS deposits,
       COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS withdrawals,
       COALESCE(SUM(CASE WHEN type = 'transfer' THEN amount ELSE 0 END), 0) AS transfers
     FROM transactions
     WHERE timestamp >= ?
     GROUP BY DATE_FORMAT(timestamp, '%Y-%m')
     ORDER BY month ASC`,
    [`${months[0]}-01 00:00:00`],
  );
  const monthlyMap = new Map(monthlyRows.map((row) => [row.month, row]));
  const monthly = months.map((key) => {
    const row = monthlyMap.get(key) || {};
    return {
      month: key,
      label: monthLabel(key),
      transactionCount: Number(row.transaction_count || 0),
      volume: money(row.volume || 0),
      deposits: money(row.deposits || 0),
      withdrawals: money(row.withdrawals || 0),
      transfers: money(row.transfers || 0),
    };
  });

  const recentRows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     ORDER BY t.timestamp DESC, t.id DESC
     LIMIT 8`,
  );

  const topCustomers = await query(
    `SELECT id, name, email, balance, account_number, status
     FROM customers ORDER BY balance DESC, id ASC LIMIT 5`,
  );

  return {
    stats: {
      totalCustomers: Number(customers.total_customers || 0),
      activeCustomers: Number(customers.active_customers || 0),
      frozenCustomers: Number(customers.frozen_customers || 0),
      totalBalance: money(customers.total_balance || 0),
      totalTransactions: Number(txns.total_transactions || 0),
      totalDeposits: money(txns.total_deposits || 0),
      totalWithdrawals: money(txns.total_withdrawals || 0),
      totalTransfers: money(txns.total_transfers || 0),
      totalVolume: money(txns.total_volume || 0),
    },
    monthly,
    recentTransactions: recentRows.map(mapAdminTransaction),
    topCustomers: topCustomers.map((row) => ({
      id: Number(row.id),
      name: row.name,
      email: row.email,
      balance: money(row.balance),
      accountNumber: row.account_number,
      status: row.status,
    })),
  };
}

export async function listCustomers({ search, status, page, limit }) {
  const clauses = [];
  const params = [];

  if (search) {
    const term = `%${search}%`;
    clauses.push('(c.name LIKE ? OR c.email LIKE ? OR c.account_number LIKE ?)');
    params.push(term, term, term);
  }
  if (status) {
    clauses.push('c.status = ?');
    params.push(status);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const countRows = await query(`SELECT COUNT(*) AS total FROM customers c ${where}`, params);
  const total = Number(countRows[0]?.total || 0);
  const offset = (page - 1) * limit;

  const rows = await query(
    `SELECT
       c.id, c.name, c.email, c.phone, c.balance, c.account_number,
       c.role, c.status, c.created_at, c.last_login_at,
       (SELECT COUNT(*) FROM transactions t WHERE t.sender_id = c.id OR t.receiver_id = c.id) AS transaction_count
     FROM customers c
     ${where}
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return {
    customers: rows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      email: row.email,
      phone: row.phone || null,
      balance: money(row.balance),
      accountNumber: row.account_number,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      transactionCount: Number(row.transaction_count || 0),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateCustomerStatus(adminId, customerId, status) {
  const rows = await query('SELECT id, name, role, status FROM customers WHERE id = ? LIMIT 1', [
    customerId,
  ]);
  const customer = rows[0];
  if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  if (Number(customer.id) === Number(adminId)) {
    throw new ApiError(400, 'SELF_STATUS_CHANGE', 'You cannot change the status of your own account.');
  }
  if (customer.role === 'admin') {
    throw new ApiError(403, 'ADMIN_PROTECTED', 'Administrator accounts cannot be frozen from this screen.');
  }
  if (customer.status === status) {
    return { id: Number(customer.id), status };
  }

  await query('UPDATE customers SET status = ? WHERE id = ?', [status, customerId]);

  await notifySafely(pool, customerId, {
    title: status === 'frozen' ? 'Account frozen' : 'Account reactivated',
    message:
      status === 'frozen'
        ? 'Your account has been temporarily frozen by an administrator. Please contact support.'
        : 'Your account has been reactivated. You can use all banking services again.',
    category: 'security',
  });

  return { id: Number(customer.id), status };
}

export async function getCustomerDetail(customerId) {
  const rows = await query(
    `SELECT id, name, email, phone, address, balance, account_number, role, status, created_at, last_login_at
     FROM customers WHERE id = ? LIMIT 1`,
    [customerId],
  );
  const customer = rows[0];
  if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');

  const totals = await query(
    `SELECT
       COUNT(*) AS total_transactions,
       COALESCE(SUM(CASE WHEN type='deposit' THEN amount ELSE 0 END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN type='withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS total_withdrawals
     FROM transactions WHERE sender_id = ? OR receiver_id = ?`,
    [customerId, customerId],
  );

  const recentRows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     WHERE t.sender_id = ? OR t.receiver_id = ?
     ORDER BY t.timestamp DESC, t.id DESC
     LIMIT 10`,
    [customerId, customerId],
  );

  return {
    customer: {
      id: Number(customer.id),
      name: customer.name,
      email: customer.email,
      phone: customer.phone || null,
      address: customer.address || null,
      balance: money(customer.balance),
      accountNumber: customer.account_number,
      role: customer.role,
      status: customer.status,
      createdAt: customer.created_at,
      lastLoginAt: customer.last_login_at,
    },
    stats: {
      totalTransactions: Number(totals[0]?.total_transactions || 0),
      totalDeposits: money(totals[0]?.total_deposits || 0),
      totalWithdrawals: money(totals[0]?.total_withdrawals || 0),
    },
    recentTransactions: recentRows.map((row) => mapTransaction(row, customerId)),
  };
}

export async function listAllTransactions(filters) {
  const clauses = [];
  const params = [];

  if (filters.customerId) {
    clauses.push('(t.sender_id = ? OR t.receiver_id = ?)');
    params.push(filters.customerId, filters.customerId);
  }
  if (filters.search) {
    const term = `%${filters.search}%`;
    clauses.push(`(
      t.reference_id LIKE ? OR t.description LIKE ?
      OR s.name LIKE ? OR s.email LIKE ?
      OR r.name LIKE ? OR r.email LIKE ?
    )`);
    params.push(term, term, term, term, term, term);
  }
  if (filters.type) {
    clauses.push('t.type = ?');
    params.push(filters.type);
  }
  if (filters.status) {
    clauses.push('t.status = ?');
    params.push(filters.status);
  }
  if (filters.from) {
    clauses.push('t.timestamp >= ?');
    params.push(`${filters.from} 00:00:00`);
  }
  if (filters.to) {
    clauses.push('t.timestamp < DATE_ADD(?, INTERVAL 1 DAY)');
    params.push(`${filters.to} 00:00:00`);
  }
  if (filters.minAmount !== undefined && filters.minAmount !== null) {
    clauses.push('ABS(t.amount) >= ?');
    params.push(money(filters.minAmount));
  }
  if (filters.maxAmount !== undefined && filters.maxAmount !== null) {
    clauses.push('ABS(t.amount) <= ?');
    params.push(money(filters.maxAmount));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const summaryRows = await query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(ABS(t.amount)), 0) AS volume
     FROM transactions t ${TRANSACTION_JOIN} ${where}`,
    params,
  );
  const total = Number(summaryRows[0]?.total || 0);
  const offset = (filters.page - 1) * filters.limit;

  const sortMap = {
    newest: 't.timestamp DESC, t.id DESC',
    oldest: 't.timestamp ASC, t.id ASC',
    amount_desc: 'ABS(t.amount) DESC, t.timestamp DESC',
    amount_asc: 'ABS(t.amount) ASC, t.timestamp DESC',
  };

  const rows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     ${where}
     ORDER BY ${sortMap[filters.sort] || sortMap.newest}
     LIMIT ? OFFSET ?`,
    [...params, filters.limit, offset],
  );

  return {
    transactions: rows.map(mapAdminTransaction),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
    summary: { totalVolume: money(summaryRows[0]?.volume || 0) },
  };
}
