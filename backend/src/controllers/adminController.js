import {
  getAdminStats,
  getCustomerDetail,
  listAllTransactions,
  listCustomers,
  updateCustomerStatus,
} from '../services/adminService.js';
import { asyncHandler } from '../utils/http.js';

export const stats = asyncHandler(async (_req, res) => {
  const data = await getAdminStats();
  res.json({ success: true, data });
});

export const customers = asyncHandler(async (req, res) => {
  const data = await listCustomers(req.query);
  res.json({ success: true, data });
});

export const customerDetail = asyncHandler(async (req, res) => {
  const data = await getCustomerDetail(Number(req.params.id));
  res.json({ success: true, data });
});

export const setCustomerStatus = asyncHandler(async (req, res) => {
  const data = await updateCustomerStatus(req.user.id, Number(req.params.id), req.body.status);
  res.json({
    success: true,
    data: {
      ...data,
      message: req.body.status === 'frozen' ? 'Customer account frozen.' : 'Customer account reactivated.',
    },
  });
});

export const transactions = asyncHandler(async (req, res) => {
  const data = await listAllTransactions(req.query);
  res.json({ success: true, data });
});
