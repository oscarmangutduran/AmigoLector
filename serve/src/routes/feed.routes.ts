import { Router } from 'express';
import { getFeed, createPost } from '../controllers/feed.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);
router.get('/', getFeed);
router.post('/post', createPost);

export default router;
