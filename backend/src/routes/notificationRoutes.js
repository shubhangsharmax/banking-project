import { Router } from 'express';
import { list, markAllRead, markRead } from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notificationQuerySchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', validate(notificationQuerySchema, 'query'), list);
router.post('/read-all', markAllRead);
router.patch('/:id/read', markRead);

export default router;
