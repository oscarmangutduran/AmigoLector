import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth.middleware';
import {
  createRoom,
  getMyRooms,
  getRoomById,
  inviteToRoom,
  getMyInvitations,
  respondToInvitation,
  deleteRoom,
  leaveRoom
} from '../controllers/room.controller';

const router = Router();

// Todas las rutas de salas requieren autenticación
router.use(authenticateJWT);

// Rutas de invitaciones (deben ir antes de /:id para no confundir 'invitations' con un ID)
router.get('/invitations', getMyInvitations);
router.post('/invitations/:id/respond', respondToInvitation);

// Rutas base de salas
router.post('/', createRoom);
router.get('/', getMyRooms);
router.get('/:id', getRoomById);
router.post('/:id/invite', inviteToRoom);
router.post('/:id/leave', leaveRoom);
router.delete('/:id', deleteRoom);

export default router;
