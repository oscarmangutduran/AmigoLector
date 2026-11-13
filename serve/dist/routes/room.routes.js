"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const room_controller_1 = require("../controllers/room.controller");
const router = (0, express_1.Router)();
// Todas las rutas de salas requieren autenticación
router.use(auth_middleware_1.authenticateJWT);
// Rutas de invitaciones (deben ir antes de /:id para no confundir 'invitations' con un ID)
router.get('/invitations', room_controller_1.getMyInvitations);
router.post('/invitations/:id/respond', room_controller_1.respondToInvitation);
// Rutas base de salas
router.post('/', room_controller_1.createRoom);
router.get('/', room_controller_1.getMyRooms);
router.get('/:id', room_controller_1.getRoomById);
router.post('/:id/invite', room_controller_1.inviteToRoom);
router.post('/:id/leave', room_controller_1.leaveRoom);
router.delete('/:id', room_controller_1.deleteRoom);
exports.default = router;
