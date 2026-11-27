import { Router } from 'express';
import {
  detail,
  downloadStatement,
  list,
  makeDeposit,
  makeTransfer,
  makeWithdrawal,
  recipientLookup,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { financialLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  lookupQuerySchema,
  moneyOperationSchema,
  statementQuerySchema,
  transactionQuerySchema,
  transferSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/export', validate(statementQuerySchema, 'query'), downloadStatement);
router.get('/recipient/lookup', validate(lookupQuerySchema, 'query'), recipientLookup);
router.get('/', validate(transactionQuerySchema, 'query'), list);
router.get('/:id', detail);

router.post('/deposit', financialLimiter, validate(moneyOperationSchema), makeDeposit);
router.post('/withdraw', financialLimiter, validate(moneyOperationSchema), makeWithdrawal);
router.post('/transfer', financialLimiter, validate(transferSchema), makeTransfer);

export default router;
