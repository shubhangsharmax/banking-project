import mysql from 'mysql2/promise';
import { env } from './env.js';

/**
 * Shared connection pool. DECIMAL columns are intentionally returned as
 * strings (mysql2 default) so no floating point maths ever touches money.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  decimalNumbers: false,
  dateStrings: false,
  charset: 'utf8mb4',
  timezone: 'local',
});

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Run a callback inside an atomic MySQL transaction.
 * The callback receives a dedicated connection and MUST use it for every
 * statement that belongs to the transaction.
 */
export async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // The original error is more useful than a rollback failure.
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}
