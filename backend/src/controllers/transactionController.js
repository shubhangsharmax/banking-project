import {
  deposit,
  getTransaction,
  listTransactions,
  lookupRecipient,
  transfer,
  withdraw,
} from '../services/transactionService.js';
import { generateStatement } from '../services/statementService.js';
import { asyncHandler } from '../utils/http.js';

export const list = asyncHandler(async (req, res) => {
  const data = await listTransactions(req.user.id, req.query);
  res.json({ success: true, data });
});

export const detail = asyncHandler(async (req, res) => {
  const data = await getTransaction(req.user.id, Number(req.params.id));
  res.json({ success: true, data: { transaction: data } });
});

export const makeDeposit = asyncHandler(async (req, res) => {
  const result = await deposit(req.user.id, req.body);
  res.status(result.duplicate ? 200 : 201).json({
    success: true,
    data: {
      ...result,
      message: result.duplicate
        ? 'This deposit was already processed.'
        : 'Deposit completed successfully.',
    },
  });
});

export const makeWithdrawal = asyncHandler(async (req, res) => {
  const result = await withdraw(req.user.id, req.body);
  res.status(result.duplicate ? 200 : 201).json({
    success: true,
    data: {
      ...result,
      message: result.duplicate
        ? 'This withdrawal was already processed.'
        : 'Withdrawal completed successfully.',
    },
  });
});

export const makeTransfer = asyncHandler(async (req, res) => {
  const result = await transfer(req.user.id, req.body);
  res.status(result.duplicate ? 200 : 201).json({
    success: true,
    data: {
      ...result,
      message: result.duplicate
        ? 'This transfer was already processed.'
        : 'Transfer completed successfully.',
    },
  });
});

export const recipientLookup = asyncHandler(async (req, res) => {
  const data = await lookupRecipient(req.user.id, req.query.email);
  res.json({ success: true, data });
});

export const downloadStatement = asyncHandler(async (req, res) => {
  const statement = await generateStatement(req.user.id, req.query);
  res.setHeader('Content-Type', statement.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${statement.filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(statement.buffer);
});
