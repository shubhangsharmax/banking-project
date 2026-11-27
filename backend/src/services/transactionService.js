import { pool, query, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/http.js';
import { generateReferenceId } from '../utils/reference.js';
import {
  absMoney,
  addMoney,
  isGreaterOrEqual,
  money,
  subtractMoney,
  toDecimal,
} from '../utils/money.js';
import {
  mapTransaction,
  TRANSACTION_COLUMNS,
  TRANSACTION_JOIN,
} from '../utils/transaction.js';
import { createNotification, notifySafely } from './notificationService.js';

const SORT_MAP = {
  newest: 't.timestamp DESC, t.id DESC',
  oldest: 't.timestamp ASC, t.id ASC',
  amount_desc: 'ABS(t.amount) DESC, t.timestamp DESC',
  amount_asc: 'ABS(t.amount) ASC, t.timestamp DESC',
};

function buildFilters(userId, filters) {
  const clauses = ['(t.sender_id = ? OR t.receiver_id = ?)'];
  const params = [userId, userId];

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

  return { where: `WHERE ${clauses.join(' AND ')}`, params };
}

export async function listTransactions(userId, filters) {
  const { where, params } = buildFilters(userId, filters);

  const summaryRows = await query(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(CASE
         WHEN t.type = 'deposit' OR (t.type = 'transfer' AND t.receiver_id = ?)
         THEN ABS(t.amount) ELSE 0 END), 0) AS credits,
       COALESCE(SUM(CASE
         WHEN t.type = 'withdrawal' OR (t.type = 'transfer' AND t.sender_id = ?)
         THEN ABS(t.amount) ELSE 0 END), 0) AS debits
     FROM transactions t
     ${TRANSACTION_JOIN}
     ${where}`,
    [userId, userId, ...params],
  );

  const total = Number(summaryRows[0]?.total || 0);
  const limit = filters.limit;
  const page = filters.page;
  const offset = (page - 1) * limit;
  const orderBy = SORT_MAP[filters.sort] || SORT_MAP.newest;

  const rows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     ${where}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  const credits = money(summaryRows[0]?.credits || 0);
  const debits = money(summaryRows[0]?.debits || 0);

  return {
    transactions: rows.map((row) => mapTransaction(row, userId)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    summary: {
      credits,
      debits,
      net: subtractMoney(credits, debits),
    },
  };
}

export async function getTransaction(userId, transactionId) {
  const rows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     WHERE t.id = ? AND (t.sender_id = ? OR t.receiver_id = ?)
     LIMIT 1`,
    [transactionId, userId, userId],
  );
  if (!rows.length) {
    throw new ApiError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
  }
  return mapTransaction(rows[0], userId);
}

export async function getTransactionsForStatement(userId, filters) {
  const { where, params } = buildFilters(userId, filters);
  const rows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     ${where}
     ORDER BY t.timestamp DESC, t.id DESC
     LIMIT 5000`,
    params,
  );
  return rows.map((row) => mapTransaction(row, userId));
}

async function findByIdempotencyKey(key, userId) {
  if (!key) return null;
  const rows = await query(
    `SELECT ${TRANSACTION_COLUMNS}
     FROM transactions t
     ${TRANSACTION_JOIN}
     WHERE t.idempotency_key = ?
     LIMIT 1`,
    [key],
  );
  if (!rows.length) return null;
  if (Number(rows[0].sender_id) !== Number(userId)) {
    throw new ApiError(409, 'REQUEST_KEY_CONFLICT', 'This request key has already been used.');
  }
  return mapTransaction(rows[0], userId);
}

async function currentBalance(userId) {
  const rows = await query('SELECT balance FROM customers WHERE id = ? LIMIT 1', [userId]);
  return rows[0] ? money(rows[0].balance) : '0.00';
}

export async function deposit(userId, { amount, description, idempotencyKey }) {
  const existing = await findByIdempotencyKey(idempotencyKey, userId);
  if (existing) {
    return { duplicate: true, transaction: existing, balance: await currentBalance(userId) };
  }

  const value = money(amount);
  const referenceId = generateReferenceId();

  try {
    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.execute(
        'SELECT id, balance, status FROM customers WHERE id = ? FOR UPDATE',
        [userId],
      );
      const user = rows[0];
      if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
      if (user.status !== 'active') {
        throw new ApiError(403, 'ACCOUNT_FROZEN', 'This account is frozen.');
      }

      const newBalance = addMoney(user.balance, value);

      await conn.execute('UPDATE customers SET balance = ? WHERE id = ?', [newBalance, userId]);
      const [insert] = await conn.execute(
        `INSERT INTO transactions
           (sender_id, receiver_id, amount, reference_id, type, status, description, balance_after, idempotency_key)
         VALUES (?, ?, ?, ?, 'deposit', 'completed', ?, ?, ?)`,
        [userId, userId, value, referenceId, description || 'Cash deposit', newBalance, idempotencyKey || null],
      );

      await createNotification(conn, userId, {
        title: 'Deposit successful',
        message: `₹${value} was deposited to your account. Reference: ${referenceId}.`,
        category: 'transaction',
      });

      return { transactionId: insert.insertId, newBalance, referenceId };
    });

    const transaction = await getTransaction(userId, result.transactionId);
    return { duplicate: false, transaction, balance: result.newBalance };
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY' && idempotencyKey) {
      const existingTransaction = await findByIdempotencyKey(idempotencyKey, userId);
      if (existingTransaction) {
        return { duplicate: true, transaction: existingTransaction, balance: await currentBalance(userId) };
      }
    }
    throw error;
  }
}

export async function withdraw(userId, { amount, description, idempotencyKey }) {
  const existing = await findByIdempotencyKey(idempotencyKey, userId);
  if (existing) {
    return { duplicate: true, transaction: existing, balance: await currentBalance(userId) };
  }

  const value = money(amount);
  const referenceId = generateReferenceId();

  try {
    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.execute(
        'SELECT id, balance, status FROM customers WHERE id = ? FOR UPDATE',
        [userId],
      );
      const user = rows[0];
      if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
      if (user.status !== 'active') {
        throw new ApiError(403, 'ACCOUNT_FROZEN', 'This account is frozen.');
      }
      if (!isGreaterOrEqual(user.balance, value)) {
        throw new ApiError(400, 'INSUFFICIENT_FUNDS', 'Your available balance is too low for this withdrawal.');
      }

      const newBalance = subtractMoney(user.balance, value);
      await conn.execute('UPDATE customers SET balance = ? WHERE id = ?', [newBalance, userId]);
      const [insert] = await conn.execute(
        `INSERT INTO transactions
           (sender_id, receiver_id, amount, reference_id, type, status, description, balance_after, idempotency_key)
         VALUES (?, ?, ?, ?, 'withdrawal', 'completed', ?, ?, ?)`,
        [userId, userId, `-${value}`, referenceId, description || 'Cash withdrawal', newBalance, idempotencyKey || null],
      );

      await createNotification(conn, userId, {
        title: 'Withdrawal successful',
        message: `₹${value} was withdrawn from your account. Reference: ${referenceId}.`,
        category: 'transaction',
      });

      return { transactionId: insert.insertId, newBalance, referenceId };
    });

    const transaction = await getTransaction(userId, result.transactionId);
    return { duplicate: false, transaction, balance: result.newBalance };
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY' && idempotencyKey) {
      const existingTransaction = await findByIdempotencyKey(idempotencyKey, userId);
      if (existingTransaction) {
        return { duplicate: true, transaction: existingTransaction, balance: await currentBalance(userId) };
      }
    }
    if (error?.code === 'INSUFFICIENT_FUNDS') {
      await notifySafely(
        pool,
        userId,
        {
          title: 'Withdrawal declined',
          message: `A withdrawal of ₹${value} could not be completed because the available balance was insufficient.`,
          category: 'alert',
        },
      );
    }
    throw error;
  }
}

export async function transfer(userId, { receiverEmail, amount, description, idempotencyKey }) {
  const existing = await findByIdempotencyKey(idempotencyKey, userId);
  if (existing) {
    return { duplicate: true, transaction: existing, balance: await currentBalance(userId) };
  }

  const receiverRows = await query(
    'SELECT id, name, email, account_number, status FROM customers WHERE email = ? LIMIT 1',
    [receiverEmail],
  );
  const receiver = receiverRows[0];
  if (!receiver) {
    throw new ApiError(404, 'RECIPIENT_NOT_FOUND', 'No Bankers account was found for that email.');
  }
  if (Number(receiver.id) === Number(userId)) {
    throw new ApiError(400, 'SELF_TRANSFER', 'You cannot transfer money to your own account.');
  }
  if (receiver.status !== 'active') {
    throw new ApiError(400, 'RECIPIENT_UNAVAILABLE', 'The recipient account is currently unavailable.');
  }

  const value = money(amount);
  const referenceId = generateReferenceId();

  try {
    const result = await withTransaction(async (conn) => {
      // Lock both rows in a deterministic order to avoid deadlocks.
      const [rows] = await conn.execute(
        `SELECT id, name, email, balance, status, account_number
         FROM customers WHERE id IN (?, ?) ORDER BY id FOR UPDATE`,
        [userId, receiver.id],
      );
      const sender = rows.find((row) => Number(row.id) === Number(userId));
      const recipient = rows.find((row) => Number(row.id) === Number(receiver.id));

      if (!sender || !recipient) {
        throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Sender or recipient account was not found.');
      }
      if (sender.status !== 'active') {
        throw new ApiError(403, 'ACCOUNT_FROZEN', 'This account is frozen.');
      }
      if (recipient.status !== 'active') {
        throw new ApiError(400, 'RECIPIENT_UNAVAILABLE', 'The recipient account is currently unavailable.');
      }
      if (!isGreaterOrEqual(sender.balance, value)) {
        throw new ApiError(400, 'INSUFFICIENT_FUNDS', 'Your available balance is too low for this transfer.');
      }

      const senderBalance = subtractMoney(sender.balance, value);
      const receiverBalance = addMoney(recipient.balance, value);

      await conn.execute('UPDATE customers SET balance = ? WHERE id = ?', [senderBalance, sender.id]);
      await conn.execute('UPDATE customers SET balance = ? WHERE id = ?', [receiverBalance, recipient.id]);

      const [insert] = await conn.execute(
        `INSERT INTO transactions
           (sender_id, receiver_id, amount, reference_id, type, status, description, balance_after, idempotency_key)
         VALUES (?, ?, ?, ?, 'transfer', 'completed', ?, ?, ?)`,
        [sender.id, recipient.id, value, referenceId, description || null, senderBalance, idempotencyKey || null],
      );

      await createNotification(conn, sender.id, {
        title: 'Transfer sent',
        message: `₹${value} was sent to ${recipient.name} (${recipient.email}). Reference: ${referenceId}.`,
        category: 'transaction',
      });
      await createNotification(conn, recipient.id, {
        title: 'Money received',
        message: `₹${value} was received from ${sender.name}. Reference: ${referenceId}.`,
        category: 'transaction',
      });

      return {
        transactionId: insert.insertId,
        newBalance: senderBalance,
        referenceId,
        recipient: {
          name: recipient.name,
          email: recipient.email,
          accountNumber: recipient.account_number,
        },
      };
    });

    const transaction = await getTransaction(userId, result.transactionId);
    return {
      duplicate: false,
      transaction,
      balance: result.newBalance,
      recipient: result.recipient,
    };
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY' && idempotencyKey) {
      const existingTransaction = await findByIdempotencyKey(idempotencyKey, userId);
      if (existingTransaction) {
        return { duplicate: true, transaction: existingTransaction, balance: await currentBalance(userId) };
      }
    }
    if (error?.code === 'INSUFFICIENT_FUNDS') {
      await notifySafely(
        pool,
        userId,
        {
          title: 'Transfer declined',
          message: `A transfer of ₹${value} to ${receiverEmail} could not be completed because the available balance was insufficient.`,
          category: 'alert',
        },
      );
    }
    throw error;
  }
}

export async function lookupRecipient(userId, email) {
  const rows = await query(
    'SELECT id, name, email, account_number, status FROM customers WHERE email = ? LIMIT 1',
    [email],
  );
  if (!rows.length) {
    throw new ApiError(404, 'RECIPIENT_NOT_FOUND', 'No Bankers account was found for that email.');
  }
  const recipient = rows[0];
  if (Number(recipient.id) === Number(userId)) {
    throw new ApiError(400, 'SELF_TRANSFER', 'This is your own account.');
  }
  return {
    name: recipient.name,
    email: recipient.email,
    accountNumber: recipient.account_number,
    available: recipient.status === 'active',
  };
}

export async function accountOverview(userId) {
  const rows = await query(
    `SELECT id, name, email, phone, address, balance, account_number, role, status, created_at, last_login_at
     FROM customers WHERE id = ? LIMIT 1`,
    [userId],
  );
  if (!rows.length) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
  const user = rows[0];

  const totals = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN type='deposit' THEN amount ELSE 0 END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN type='withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS total_withdrawals,
       COUNT(*) AS total_transactions
     FROM transactions
     WHERE (sender_id = ? OR receiver_id = ?)`,
    [userId, userId],
  );

  return {
    balance: money(user.balance),
    availableBalance: money(user.balance),
    totalDeposits: money(totals[0]?.total_deposits || 0),
    totalWithdrawals: money(totals[0]?.total_withdrawals || 0),
    totalTransactions: Number(totals[0]?.total_transactions || 0),
  };
}

export { absMoney, toDecimal };
