import { getDashboard } from '../services/dashboardService.js';
import { accountOverview } from '../services/transactionService.js';
import { asyncHandler } from '../utils/http.js';

export const dashboard = asyncHandler(async (req, res) => {
  const data = await getDashboard(req.user.id);
  res.json({ success: true, data });
});

export const overview = asyncHandler(async (req, res) => {
  const data = await accountOverview(req.user.id);
  res.json({ success: true, data });
});
