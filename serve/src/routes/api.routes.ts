import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import {
  login,
  register,
  forgotPassword,
  resetPassword,
  googleDemoLogin,
  getProfile,
  updateProfile,
  getFeed,
  createPost,
  getBooks,
  addBook,
  updateUserBook,
  deleteUserBook,
  getFriendsData,
  respondFriendRequest,
  sendFriendRequest,
  removeFriend,
  getRooms,
  createRoom,
  postRoomMessage,
  getChatMessages,
  sendChatMessage,
} from '../controllers/api.controller';

const router = Router();

// Auth
router.post('/auth/login', login);
router.post('/auth/register', register);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.post('/auth/google', googleDemoLogin);

// Perfil
router.get('/users/profile', authenticate, getProfile);
router.put('/users/profile', authenticate, updateProfile);

// Muro / Publicaciones
router.get('/feed', authenticate, getFeed);
router.post('/feed/post', authenticate, createPost);

// Mis Libros
router.get('/books', authenticate, getBooks);
router.post('/books', authenticate, addBook);
router.put('/books/:id', authenticate, updateUserBook);
router.delete('/books/:id', authenticate, deleteUserBook);

// Amigos
router.get('/friends', authenticate, getFriendsData);
router.post('/friends/request', authenticate, sendFriendRequest);
router.put('/friends/request/:id', authenticate, respondFriendRequest);
router.delete('/friends/:friendId', authenticate, removeFriend);

// Salas de Lectura
router.get('/rooms', authenticate, getRooms);
router.post('/rooms', authenticate, createRoom);
router.post('/rooms/:roomId/messages', authenticate, postRoomMessage);

// Chat e invitaciones internas
router.get('/chat/:friendId', authenticate, getChatMessages);
router.post('/chat/:friendId', authenticate, sendChatMessage);

export default router;
