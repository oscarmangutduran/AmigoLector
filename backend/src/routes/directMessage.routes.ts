import { Router } from 'express';
import { getDirectMessages } from '../controllers/directMessage.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/:friendId', getDirectMessages);

export default router;
