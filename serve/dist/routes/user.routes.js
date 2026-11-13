"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Aplicar middleware de autenticación a todas las rutas de usuario
router.use(auth_middleware_1.authenticateJWT);
router.get('/profile', user_controller_1.getProfile);
router.put('/profile', user_controller_1.updateProfile);
router.get('/notifications/count', user_controller_1.getNotificationCount);
exports.default = router;
