import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth.middleware';
import {
  searchUsers,
  sendRequest,
  acceptRequest,
  rejectRequest,
  getFriends,
  getPendingRequests
} from '../controllers/friend.controller';

const router = Router();

// Todas las rutas de amigos requieren autenticación
router.use(authenticateJWT);

router.get('/search', searchUsers);
router.post('/request', sendRequest);
router.get('/requests/pending', getPendingRequests);
router.put('/request/:requestId/accept', acceptRequest);
router.delete('/request/:requestId/reject', rejectRequest);
router.get('/', getFriends);

export default router;
