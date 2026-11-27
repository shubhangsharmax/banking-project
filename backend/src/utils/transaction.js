import { toDecimal } from './money.js';

/**
 * Convert a raw joined transaction row into the API shape used by the UI.
 * `direction` is from the perspective of the signed-in customer.
 */
export function mapTransaction(row, userId) {
  const uid = Number(userId);
  const senderId = Number(row.sender_id);
  const receiverId = Number(row.receiver_id);
  const amount = toDecimal(row.amount);
  const type =
    row.type ||
    (senderId === receiverId
      ? amount.gte(0)
        ? 'deposit'
        : 'withdrawal'
      : 'transfer');

  let direction;
  if (type === 'deposit') direction = 'credit';
  else if (type === 'withdrawal') direction = 'debit';
  else direction = senderId === uid ? 'debit' : 'credit';

  const isSelf = senderId === receiverId;
  const counterparty = isSelf
    ? null
    : senderId === uid
      ? {
          id: receiverId,
          name: row.receiver_name,
          email: row.receiver_email,
          accountNumber: row.receiver_account_number,
        }
      : {
          id: senderId,
          name: row.sender_name,
          email: row.sender_email,
          accountNumber: row.sender_account_number,
        };

  return {
    id: Number(row.id),
    referenceId: row.reference_id,
    type,
    status: row.status || 'completed',
    direction,
    amount: amount.abs().toFixed(2),
    signedAmount: (direction === 'credit' ? amount.abs() : amount.abs().neg()).toFixed(2),
    description: row.description || null,
    balanceAfter: row.balance_after != null ? toDecimal(row.balance_after).toFixed(2) : null,
    date: row.timestamp,
    counterparty,
  };
}

export const TRANSACTION_JOIN = `
  LEFT JOIN customers s ON s.id = t.sender_id
  LEFT JOIN customers r ON r.id = t.receiver_id
`;

export const TRANSACTION_COLUMNS = `
  t.id, t.sender_id, t.receiver_id, t.amount, t.timestamp,
  t.reference_id, t.type, t.status, t.description, t.balance_after,
  s.name AS sender_name, s.email AS sender_email, s.account_number AS sender_account_number,
  r.name AS receiver_name, r.email AS receiver_email, r.account_number AS receiver_account_number
`;
