import { query } from '../config/database.js';

/**
 * Create a notification using either a pool or an active transaction
 * connection. Callers inside a money transaction pass the connection so the
 * notification commits atomically with the transaction.
 */
export async function createNotification(executor, customerId, { title, message, category = 'system' }) {
  const [result] = await executor.execute(
    `INSERT INTO notifications (customer_id, title, message, category)
     VALUES (?, ?, ?, ?)`,
    [customerId, title, message, category],
  );
  return result.insertId;
}

/** Best-effort notification for non-critical events; never breaks the request. */
export async function notifySafely(executor, customerId, payload) {
  try {
    return await createNotification(executor, customerId, payload);
  } catch (error) {
    console.error('[notification]', error.message);
    return null;
  }
}

export async function listNotifications(customerId, { limit, unreadOnly }) {
  const where = unreadOnly ? 'AND is_read = 0' : '';
  const rows = await query(
    `SELECT id, title, message, category, is_read, created_at
     FROM notifications
     WHERE customer_id = ? ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [customerId, limit],
  );

  const countRows = await query(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS unread
     FROM notifications WHERE customer_id = ?`,
    [customerId],
  );

  return {
    notifications: rows.map((row) => ({
      id: Number(row.id),
      title: row.title,
      message: row.message,
      category: row.category,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    })),
    unreadCount: Number(countRows[0]?.unread || 0),
    total: Number(countRows[0]?.total || 0),
  };
}

export async function markNotificationRead(customerId, notificationId) {
  const result = await query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND customer_id = ?',
    [notificationId, customerId],
  );
  return result.affectedRows > 0;
}

export async function markAllNotificationsRead(customerId) {
  const result = await query(
    'UPDATE notifications SET is_read = 1 WHERE customer_id = ? AND is_read = 0',
    [customerId],
  );
  return result.affectedRows;
}
