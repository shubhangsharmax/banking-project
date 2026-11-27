import { Router } from 'express';
import { dashboard, overview } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', dashboard);
router.get('/overview', overview);

export default router;
