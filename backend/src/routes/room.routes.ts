import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth.middleware';
import { createRoom, getPublicRooms, getMyRooms, joinRoom, getRoomMessages } from '../controllers/room.controller';

const router = Router();

router.use(authenticateJWT);

router.post('/', createRoom);
router.get('/public', getPublicRooms);
router.get('/my-rooms', getMyRooms);
router.post('/:id/join', joinRoom);
router.get('/:id/messages', getRoomMessages);

export default router;
