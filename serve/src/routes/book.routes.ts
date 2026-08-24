import { Router } from 'express';
import { getMyBooks, addBook, updateBookStatus, removeBook } from '../controllers/book.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

// Todas las rutas de libros requieren autenticación
router.use(authenticateJWT);

router.get('/my-books', getMyBooks);
router.post('/', addBook);
router.put('/:id', updateBookStatus);
router.delete('/:id', removeBook);

export default router;
