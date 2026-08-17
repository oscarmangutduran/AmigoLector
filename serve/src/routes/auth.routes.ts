import { Router } from 'express';
import { register, login, googleLogin, requestPasswordReset, completePasswordReset } from '../controllers/auth.controller';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleLogin);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', completePasswordReset);

export default router;
