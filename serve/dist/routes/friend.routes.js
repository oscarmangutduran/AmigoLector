"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const friend_controller_1 = require("../controllers/friend.controller");
const router = (0, express_1.Router)();
// Todas las rutas de amigos requieren autenticación
router.use(auth_middleware_1.authenticateJWT);
router.get('/search', friend_controller_1.searchUsers);
router.post('/request', friend_controller_1.sendRequest);
router.get('/requests/pending', friend_controller_1.getPendingRequests);
router.put('/request/:requestId/accept', friend_controller_1.acceptRequest);
router.delete('/request/:requestId/reject', friend_controller_1.rejectRequest);
router.get('/', friend_controller_1.getFriends);
exports.default = router;
