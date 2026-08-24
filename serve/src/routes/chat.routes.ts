import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth.middleware';
import { sendMessage, getMessages } from '../controllers/chat.controller';

const router = Router();

router.use(authenticateJWT);

router.post('/', sendMessage);
router.get('/:friendId', getMessages);

export default router;
