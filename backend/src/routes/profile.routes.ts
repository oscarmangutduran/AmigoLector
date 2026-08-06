import { Router } from 'express';
import { getUserProfile, addBook, removeBook } from '../controllers/profile.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', getUserProfile);
router.post('/books', addBook);
router.delete('/books/:id', removeBook);

export default router;
