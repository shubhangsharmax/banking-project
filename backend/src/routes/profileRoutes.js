import { Router } from 'express';
import { password, show, update } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', show);
router.put('/', validate(updateProfileSchema), update);
router.put('/password', validate(changePasswordSchema), password);

export default router;
