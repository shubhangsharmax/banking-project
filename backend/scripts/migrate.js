import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

async function columnExists(connection, table, column) {
  const [rows] = await connection.execute(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column],
  );
  return rows.length > 0;
}

async function indexExists(connection, table, indexName) {
  const [rows] = await connection.execute(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [table, indexName],
  );
  return rows.length > 0;
}

async function addColumn(connection, table, column, definition) {
  if (await columnExists(connection, table, column)) {
    console.log(`[migrate] ${table}.${column} already exists`);
    return;
  }
  await connection.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  console.log(`[migrate] added ${table}.${column}`);
}

async function addIndex(connection, table, indexName, definition) {
  if (await indexExists(connection, table, indexName)) {
    console.log(`[migrate] index ${indexName} already exists`);
    return;
  }
  await connection.query(`ALTER TABLE \`${table}\` ADD ${definition}`);
  console.log(`[migrate] added index ${indexName}`);
}

async function countRows(connection, table) {
  const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
  return Number(rows[0].count);
}

async function main() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: false,
  });

  try {
    console.log(`[migrate] database: ${env.db.database}`);
    const before = {
      customers: await countRows(connection, 'customers'),
      transactions: await countRows(connection, 'transactions'),
    };
    console.log(`[migrate] rows before: ${JSON.stringify(before)}`);

    // ------------------------- customers -------------------------
    await addColumn(connection, 'customers', 'phone', 'VARCHAR(20) NULL');
    await addColumn(connection, 'customers', 'address', 'VARCHAR(255) NULL');
    await addColumn(connection, 'customers', 'account_number', 'VARCHAR(20) NULL');
    await addColumn(
      connection,
      'customers',
      'role',
      "ENUM('customer','admin') NOT NULL DEFAULT 'customer'",
    );
    await addColumn(
      connection,
      'customers',
      'status',
      "ENUM('active','frozen') NOT NULL DEFAULT 'active'",
    );
    await addColumn(
      connection,
      'customers',
      'created_at',
      'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP',
    );
    await addColumn(
      connection,
      'customers',
      'updated_at',
      'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
    );
    await addColumn(connection, 'customers', 'last_login_at', 'TIMESTAMP NULL DEFAULT NULL');
    await addColumn(connection, 'customers', 'token_version', 'INT NOT NULL DEFAULT 0');

    await connection.query(
      `UPDATE customers
       SET account_number = CONCAT('BNK', LPAD(id, 10, '0'))
       WHERE account_number IS NULL OR account_number = ''`,
    );
    console.log('[migrate] backfilled customer account numbers');

    await addIndex(
      connection,
      'customers',
      'uniq_customer_account',
      'UNIQUE KEY uniq_customer_account (account_number)',
    );
    await addIndex(
      connection,
      'customers',
      'idx_customers_status',
      'KEY idx_customers_status (status)',
    );

    // ------------------------ transactions -----------------------
    await addColumn(connection, 'transactions', 'reference_id', 'VARCHAR(32) NULL');
    await addColumn(
      connection,
      'transactions',
      'type',
      "ENUM('deposit','withdrawal','transfer') NULL",
    );
    await addColumn(
      connection,
      'transactions',
      'status',
      "ENUM('completed','failed','pending') NOT NULL DEFAULT 'completed'",
    );
    await addColumn(connection, 'transactions', 'description', 'VARCHAR(255) NULL');
    await addColumn(connection, 'transactions', 'balance_after', 'DECIMAL(10,2) NULL');
    await addColumn(connection, 'transactions', 'idempotency_key', 'VARCHAR(64) NULL');

    await connection.query(
      `UPDATE transactions
       SET type = CASE
         WHEN sender_id = receiver_id AND amount >= 0 THEN 'deposit'
         WHEN sender_id = receiver_id THEN 'withdrawal'
         ELSE 'transfer'
       END
       WHERE type IS NULL`,
    );
    console.log('[migrate] backfilled transaction types');

    await connection.query(
      `UPDATE transactions
       SET reference_id = CONCAT(
         'TXN',
         COALESCE(DATE_FORMAT(timestamp, '%Y%m%d'), '19700101'),
         LPAD(id, 6, '0')
       )
       WHERE reference_id IS NULL OR reference_id = ''`,
    );
    console.log('[migrate] backfilled transaction reference IDs');

    await addIndex(
      connection,
      'transactions',
      'uniq_txn_reference',
      'UNIQUE KEY uniq_txn_reference (reference_id)',
    );
    await addIndex(
      connection,
      'transactions',
      'uniq_txn_idempotency',
      'UNIQUE KEY uniq_txn_idempotency (idempotency_key)',
    );
    await addIndex(
      connection,
      'transactions',
      'idx_txn_type_time',
      'KEY idx_txn_type_time (type, timestamp)',
    );
    await addIndex(
      connection,
      'transactions',
      'idx_txn_status',
      'KEY idx_txn_status (status)',
    );

    // ------------------------ notifications ----------------------
    await connection.query(
      `CREATE TABLE IF NOT EXISTS notifications (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        customer_id INT NOT NULL,
        title VARCHAR(120) NOT NULL,
        message VARCHAR(500) NOT NULL,
        category ENUM('transaction','account','security','alert','system') NOT NULL DEFAULT 'system',
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_notifications_customer (customer_id, is_read, created_at),
        CONSTRAINT fk_notifications_customer
          FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
    console.log('[migrate] notifications table ready');

    const after = {
      customers: await countRows(connection, 'customers'),
      transactions: await countRows(connection, 'transactions'),
    };
    console.log(`[migrate] rows after:  ${JSON.stringify(after)}`);
    if (before.customers !== after.customers || before.transactions !== after.transactions) {
      throw new Error('Row counts changed during migration. Please restore from backup.');
    }
    console.log('[migrate] completed successfully. Existing data preserved.');
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('[migrate] failed:', error.message);
  process.exit(1);
});
