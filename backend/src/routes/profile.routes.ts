import { Router } from 'express';
import { getUserProfile, updateProfile, deleteAccount } from '../controllers/profile.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', getUserProfile);
router.put('/', updateProfile);
router.delete('/', authenticateJWT, deleteAccount);

export default router;
