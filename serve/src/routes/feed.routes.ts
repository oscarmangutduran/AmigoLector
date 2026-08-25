import { Router } from 'express';
import { getFeed } from '../controllers/feed.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);
router.get('/', getFeed);

export default router;
