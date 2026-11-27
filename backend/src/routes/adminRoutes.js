import { Router } from 'express';
import {
  customerDetail,
  customers,
  setCustomerStatus,
  stats,
  transactions,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminCustomerQuerySchema,
  adminCustomerStatusSchema,
  adminTransactionQuerySchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/stats', stats);
router.get('/customers', validate(adminCustomerQuerySchema, 'query'), customers);
router.get('/customers/:id', customerDetail);
router.patch('/customers/:id/status', validate(adminCustomerStatusSchema), setCustomerStatus);
router.get('/transactions', validate(adminTransactionQuerySchema, 'query'), transactions);

export default router;
