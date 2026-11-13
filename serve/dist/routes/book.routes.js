"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const book_controller_1 = require("../controllers/book.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Todas las rutas de libros requieren autenticación
router.use(auth_middleware_1.authenticateJWT);
router.get('/my-books', book_controller_1.getMyBooks);
router.post('/', book_controller_1.addBook);
router.put('/:id', book_controller_1.updateBookStatus);
router.delete('/:id', book_controller_1.removeBook);
exports.default = router;
