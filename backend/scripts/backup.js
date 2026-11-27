import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backupDir = path.resolve(__dirname, '../../backups');

function pad(value) {
  return String(value).padStart(2, '0');
}

function stamp() {
  const now = new Date();
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function escapeSql(value) {
  if (value === null || value === undefined) return 'NULL';
  if (value instanceof Date) {
    return `'${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}'`;
  }
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? '1' : '0';
  const text = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\0/g, '\\0');
  return `'${text}'`;
}

async function main() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
  });

  try {
    fs.mkdirSync(backupDir, { recursive: true });
    const timestamp = stamp();
    const sqlPath = path.join(backupDir, `${env.db.database}-${timestamp}.sql`);
    const jsonPath = path.join(backupDir, `${env.db.database}-${timestamp}.json`);

    const [tables] = await connection.query('SHOW TABLES');
    const tableNames = tables.map((row) => Object.values(row)[0]);
    const json = { database: env.db.database, createdAt: new Date().toISOString(), tables: {} };
    const sqlLines = [
      `-- Bankers database backup`,
      `-- Database: ${env.db.database}`,
      `-- Created: ${new Date().toISOString()}`,
      `-- Restore with: mysql -u <user> -p ${env.db.database} < this-file.sql`,
      '',
      'SET FOREIGN_KEY_CHECKS = 0;',
      'SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";',
      '',
    ];

    const counts = {};
    for (const table of tableNames) {
      const [createRows] = await connection.query(`SHOW CREATE TABLE \`${table}\``);
      const createSql = createRows[0]['Create Table'];
      const [rows] = await connection.query(`SELECT * FROM \`${table}\``);
      counts[table] = rows.length;
      json.tables[table] = rows;

      sqlLines.push(`DROP TABLE IF EXISTS \`${table}\`;`);
      sqlLines.push(`${createSql};`);
      sqlLines.push('');

      if (rows.length) {
        const columns = Object.keys(rows[0]);
        const columnSql = columns.map((column) => `\`${column}\``).join(', ');
        for (const row of rows) {
          const values = columns.map((column) => escapeSql(row[column])).join(', ');
          sqlLines.push(`INSERT INTO \`${table}\` (${columnSql}) VALUES (${values});`);
        }
        sqlLines.push('');
      }
    }

    sqlLines.push('SET FOREIGN_KEY_CHECKS = 1;', '');

    fs.writeFileSync(sqlPath, sqlLines.join('\n'), 'utf8');
    fs.writeFileSync(jsonPath, JSON.stringify(json, null, 2), 'utf8');

    console.log(`[backup] SQL backup:  ${sqlPath}`);
    console.log(`[backup] JSON backup: ${jsonPath}`);
    console.log(`[backup] Row counts: ${JSON.stringify(counts)}`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('[backup] failed:', error.message);
  process.exit(1);
});
