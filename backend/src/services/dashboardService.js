import { query } from '../config/database.js';
import { money, subtractMoney, addMoney } from '../utils/money.js';
import { mapTransaction, TRANSACTION_COLUMNS, TRANSACTION_JOIN } from '../utils/transaction.js';
import { ApiError } from '../utils/http.js';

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
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push(monthKey(date));
  }
  return months;
}

export async function getDashboard(userId) {
  const userRows = await query(
    `SELECT id, name, email, phone, address, balance, account_number, role, status, created_at, last_login_at
     FROM customers WHERE id = ? LIMIT 1`,
    [userId],
  );
  const user = userRows[0];
  if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');

  const totalsRows = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS total_withdrawals,
       COALESCE(SUM(CASE WHEN type = 'transfer' AND sender_id = ? AND receiver_id <> ? THEN amount ELSE 0 END), 0) AS total_transfers_out,
       COALESCE(SUM(CASE WHEN type = 'transfer' AND receiver_id = ? AND sender_id <> ? THEN amount ELSE 0 END), 0) AS total_transfers_in,
       COUNT(*) AS total_transactions
     FROM transactions
     WHERE sender_id = ? OR receiver_id = ?`,
    [userId, userId, userId, userId, userId, userId],
  );
  const totals = totalsRows[0] || {};

  const months = lastSixMonths();
  const startMonth = months[0];
  const monthlyRows = await query(
    `SELECT
       DATE_FORMAT(timestamp, '%Y-%m') AS month,
       COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) AS deposits,
       COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS withdrawals,
       COALESCE(SUM(CASE WHEN type = 'transfer' AND sender_id = ? AND receiver_id <> ? THEN amount ELSE 0 END), 0) AS transfers_out,
       COALESCE(SUM(CASE WHEN type = 'transfer' AND receiver_id = ? AND sender_id <> ? THEN amount ELSE 0 END), 0) AS transfers_in,
       COUNT(*) AS transaction_count
     FROM transactions
     WHERE (sender_id = ? OR receiver_id = ?)
       AND timestamp >= ?
     GROUP BY DATE_FORMAT(timestamp, '%Y-%m')
     ORDER BY month ASC`,
    [userId, userId, userId, userId, userId, userId, `${startMonth}-01 00:00:00`],
  );

  const monthlyMap = new Map(monthlyRows.map((row) => [row.month, row]));
  const monthly = months.map((key) => {
    const row = monthlyMap.get(key) || {};
    const deposits = money(row.deposits || 0);
    const withdrawals = money(row.withdrawals || 0);
    const transfersIn = money(row.transfers_in || 0);
    const transfersOut = money(row.transfers_out || 0);
    return {
      month: key,
      label: monthLabel(key),
      deposits,
      withdrawals,
      transfersIn,
      transfersOut,
      income: addMoney(deposits, transfersIn),
      expenses: addMoney(withdrawals, transfersOut),
      transactionCount: Number(row.transaction_count || 0),
    };
  });

  const current = monthly[monthly.length - 1] || {
    income: '0.00',
    expenses: '0.00',
    deposits: '0.00',
    withdrawals: '0.00',
    transfersIn: '0.00',
    transfersOut: '0.00',
    transactionCount: 0,
  };

  const recentRows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     WHERE t.sender_id = ? OR t.receiver_id = ?
     ORDER BY t.timestamp DESC, t.id DESC
     LIMIT 6`,
    [userId, userId],
  );

  const unreadRows = await query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE customer_id = ? AND is_read = 0',
    [userId],
  );

  const monthlyNet = subtractMoney(current.income, current.expenses);
  const savingsRate = Number(current.income) > 0
    ? Math.round((Number(monthlyNet) / Number(current.income)) * 100)
    : 0;

  return {
    user: {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      phone: user.phone || null,
      address: user.address || null,
      balance: money(user.balance),
      accountNumber: user.account_number,
      role: user.role,
      status: user.status,
      memberSince: user.created_at,
      lastLoginAt: user.last_login_at,
    },
    stats: {
      totalBalance: money(user.balance),
      availableBalance: money(user.balance),
      totalDeposits: money(totals.total_deposits || 0),
      totalWithdrawals: money(totals.total_withdrawals || 0),
      totalTransfersIn: money(totals.total_transfers_in || 0),
      totalTransfersOut: money(totals.total_transfers_out || 0),
      totalTransactions: Number(totals.total_transactions || 0),
      monthlyIncome: current.income,
      monthlyExpenses: current.expenses,
      monthlyNet,
      monthlyTransactions: current.transactionCount,
      savingsRate,
    },
    monthly,
    breakdown: {
      deposits: current.deposits,
      withdrawals: current.withdrawals,
      transfersIn: current.transfersIn,
      transfersOut: current.transfersOut,
    },
    recentTransactions: recentRows.map((row) => mapTransaction(row, userId)),
    unreadNotifications: Number(unreadRows[0]?.unread || 0),
  };
}
