import { Router } from 'express';
import { getMyBooks, addBook, removeBook } from '../controllers/book.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticateJWT, getMyBooks);
router.post('/', authenticateJWT, addBook);
router.delete('/:id', authenticateJWT, removeBook);

export default router;
