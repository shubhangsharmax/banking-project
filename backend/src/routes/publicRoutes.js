import { Router } from 'express';
import { config, health } from '../controllers/publicController.js';

const router = Router();

router.get('/config', config);
router.get('/health', health);

export default router;
