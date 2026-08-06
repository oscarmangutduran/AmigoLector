import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth.middleware';
import { 
  searchUsers, 
  sendFriendRequest, 
  acceptFriendRequest, 
  rejectFriendRequest, 
  removeFriend, 
  getFriendsAndRequests,
  sendRecommendation,
  getNotifications
} from '../controllers/friend.controller';

const router = Router();

// Todas las rutas de amigos están protegidas
router.use(authenticateJWT);

router.get('/search', searchUsers);
router.post('/request', sendFriendRequest);
router.put('/accept/:senderId', acceptFriendRequest);
router.put('/reject/:senderId', rejectFriendRequest);
router.delete('/:friendId', removeFriend);
router.get('/list', getFriendsAndRequests);

router.post('/recommendations', sendRecommendation);
router.get('/notifications', getNotifications);

export default router;
