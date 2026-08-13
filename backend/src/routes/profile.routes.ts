import { Router } from 'express';
import { getUserProfile, addBook, removeBook, deleteAccount } from '../controllers/profile.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', getUserProfile);
router.post('/books', addBook);
router.delete('/books/:id', removeBook);
router.delete('/', deleteAccount);

export default router;
