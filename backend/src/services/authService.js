import { query, withTransaction } from '../config/database.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';
import { generateReferenceId } from '../utils/reference.js';
import { hashPassword, needsRehash, verifyPassword } from '../utils/password.js';
import { money } from '../utils/money.js';
import { createNotification } from './notificationService.js';

const PUBLIC_COLUMNS = `
  id, name, email, phone, address, balance, account_number,
  role, status, created_at, last_login_at
`;

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    address: user.address || null,
    balance: money(user.balance ?? 0),
    accountNumber: user.account_number,
    role: user.role,
    status: user.status,
    createdAt: user.created_at,
    lastLoginAt: user.last_login_at,
  };
}

export function buildAccountNumber(id) {
  return `BNK${String(id).padStart(10, '0')}`;
}

export async function findUserById(id) {
  const rows = await query(`SELECT ${PUBLIC_COLUMNS} FROM customers WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function registerCustomer({ name, email, password }) {
  const existing = await query('SELECT id FROM customers WHERE email = ? LIMIT 1', [email]);
  if (existing.length) {
    throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);
  const welcomeBonus = money(env.welcomeBonus);
  const referenceId = generateReferenceId('WLC');

  let userId;
  try {
    userId = await withTransaction(async (conn) => {
      const [insertResult] = await conn.execute(
        `INSERT INTO customers (name, email, password, balance, role, status)
         VALUES (?, ?, ?, ?, 'customer', 'active')`,
        [name, email, passwordHash, welcomeBonus],
      );
      const id = insertResult.insertId;
      const accountNumber = buildAccountNumber(id);

      await conn.execute('UPDATE customers SET account_number = ? WHERE id = ?', [accountNumber, id]);

      await conn.execute(
        `INSERT INTO transactions
           (sender_id, receiver_id, amount, reference_id, type, status, description, balance_after)
         VALUES (?, ?, ?, ?, 'deposit', 'completed', ?, ?)`,
        [id, id, welcomeBonus, referenceId, 'Welcome bonus', welcomeBonus],
      );

      await createNotification(conn, id, {
        title: 'Welcome to Bankers',
        message: `Your account ${accountNumber} is ready. A welcome balance of ₹${welcomeBonus} has been credited.`,
        category: 'account',
      });

      return id;
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    }
    throw error;
  }

  const user = await findUserById(userId);
  return user;
}

export async function authenticateCustomer({ email, password }) {
  const rows = await query(
    'SELECT * FROM customers WHERE email = ? LIMIT 1',
    [email],
  );
  const user = rows[0];

  // Same generic message for unknown email and wrong password.
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'ACCOUNT_FROZEN', 'This account is frozen. Please contact support.');
  }

  // Transparently upgrade legacy Werkzeug hashes to bcrypt after a successful login.
  if (needsRehash(user.password)) {
    try {
      const upgraded = await hashPassword(password);
      await query('UPDATE customers SET password = ? WHERE id = ?', [upgraded, user.id]);
      user.password = upgraded;
    } catch (error) {
      console.error('[password-upgrade]', error.message);
    }
  }

  await query('UPDATE customers SET last_login_at = NOW() WHERE id = ?', [user.id]);

  const fresh = await findUserById(user.id);
  return fresh;
}
