import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

function usage() {
  console.log('Usage: npm run create-admin -- <email> <password> [name]');
  console.log('Example: npm run create-admin -- admin@example.com "StrongPass123" "Bank Admin"');
}

async function main() {
  const [email, password, ...nameParts] = process.argv.slice(2);
  if (!email || !password) {
    usage();
    process.exit(1);
  }
  const normalisedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalisedEmail)) {
    console.error('[admin] invalid email address');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('[admin] password must be at least 8 characters');
    process.exit(1);
  }

  const name = nameParts.join(' ').trim() || 'Bank Administrator';
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
  });

  try {
    const [rows] = await connection.execute(
      'SELECT id, role FROM customers WHERE email = ? LIMIT 1',
      [normalisedEmail],
    );

    if (rows.length) {
      await connection.execute(
        `UPDATE customers SET role = 'admin', status = 'active', password = ? WHERE id = ?`,
        [passwordHash, rows[0].id],
      );
      console.log(`[admin] existing account ${normalisedEmail} promoted to administrator.`);
    } else {
      const [result] = await connection.execute(
        `INSERT INTO customers (name, email, password, balance, role, status)
         VALUES (?, ?, ?, 0.00, 'admin', 'active')`,
        [name, normalisedEmail, passwordHash],
      );
      const accountNumber = `BNK${String(result.insertId).padStart(10, '0')}`;
      await connection.execute('UPDATE customers SET account_number = ? WHERE id = ?', [
        accountNumber,
        result.insertId,
      ]);
      console.log(`[admin] administrator created: ${normalisedEmail} (${accountNumber})`);
    }
    console.log('[admin] You can now sign in through the normal login page.');
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('[admin] failed:', error.message);
  process.exit(1);
});
