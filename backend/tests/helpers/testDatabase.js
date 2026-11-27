import mysql from 'mysql2/promise';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');
export const TEST_DB = process.env.TEST_DB_NAME || 'banking_system_test';

const ADMIN_DB = {
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
};

// Known Werkzeug hashes for the password "Test@1234"
const SCRYPT_HASH =
  'scrypt:32768:8:1$wkAcN8XFkqcozlPS$f0d267c6ae30f96994420409a75d28b36e60f5e1ae966fe89eb7f7813ebab1308d191c9c5d5d02266abe1363c5bb6ca26ca80c1f1b89f5e158473634dffba8d3';
const PBKDF2_HASH =
  'pbkdf2:sha256:600000$N04DoZDSGmURiPyg$db812e1cd5ca234f5b1a3a9167bec1534b98b13d15ba43688282f05d073e7e6b';

export async function createTestDatabase() {
  const admin = await mysql.createConnection(ADMIN_DB);
  try {
    await admin.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
    await admin.query(`CREATE DATABASE \`${TEST_DB}\` CHARACTER SET utf8mb4`);
  } finally {
    await admin.end();
  }

  const connection = await mysql.createConnection({ ...ADMIN_DB, database: TEST_DB });
  try {
    await connection.query(`
      CREATE TABLE customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        balance DECIMAL(10,2) DEFAULT 0.00
      ) ENGINE=InnoDB
    `);
    await connection.query(`
      CREATE TABLE transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_id INT NOT NULL,
        receiver_id INT NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES customers(id),
        FOREIGN KEY (receiver_id) REFERENCES customers(id)
      ) ENGINE=InnoDB
    `);

    await connection.query(
      `INSERT INTO customers (id, name, email, password, balance) VALUES
       (1, 'Alice Sharma', 'alice@test.local', ?, 50000.00),
       (2, 'Bob Verma', 'bob@test.local', ?, 25000.00),
       (3, 'Admin User', 'admin@test.local', 'placeholder', 0.00)`,
      [SCRYPT_HASH, PBKDF2_HASH],
    );

    await connection.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, timestamp) VALUES
       (1, 1, 10000.00, '2026-09-05 10:00:00'),
       (1, 1, -2000.00, '2026-10-11 12:30:00'),
       (1, 2, 5000.00, '2026-11-02 09:15:00')`,
    );
  } finally {
    await connection.end();
  }

  execFileSync(process.execPath, ['scripts/migrate.js'], {
    cwd: backendRoot,
    env: { ...process.env, DB_NAME: TEST_DB },
    stdio: 'pipe',
  });

  const after = await mysql.createConnection({ ...ADMIN_DB, database: TEST_DB });
  try {
    const bcrypt = await import('bcrypt');
    const adminHash = await bcrypt.default.hash('Admin@1234', 10);
    await after.execute(
      `UPDATE customers SET role = 'admin', password = ? WHERE email = 'admin@test.local'`,
      [adminHash],
    );
  } finally {
    await after.end();
  }
}

export async function dropTestDatabase() {
  if (process.env.KEEP_TEST_DB === '1') return;
  const admin = await mysql.createConnection(ADMIN_DB);
  try {
    await admin.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
  } finally {
    await admin.end();
  }
}

export const TEST_USERS = {
  alice: { email: 'alice@test.local', password: 'Test@1234' },
  bob: { email: 'bob@test.local', password: 'Test@1234' },
  admin: { email: 'admin@test.local', password: 'Admin@1234' },
};
