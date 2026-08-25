import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/user.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

// Aplicar middleware de autenticación a todas las rutas de usuario
router.use(authenticateJWT);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

export default router;
