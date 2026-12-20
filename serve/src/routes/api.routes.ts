import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import {
  login,
  register,
  forgotPassword,
  resetPassword,
  googleAuthStatus,
  googleAuthStart,
  googleAuthCallback,
  googleAuthToken,
  getProfile,
  updateProfile,
  deleteAccount,
  getFeed,
  createPost,
  updatePost,
  deletePost,
  togglePostLike,
  togglePostSave,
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
  updateRoom,
  deleteRoom,
  joinRoom,
  respondRoomJoinRequest,
  postRoomMessage,
  getUnreadChatsSummary,
  getChatMessages,
  sendChatMessage,
  getSyncSnapshot,
  downloadAndroidApk,
} from '../controllers/api.controller';

const router = Router();

// Auth
router.post('/auth/login', login);
router.post('/auth/register', register);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.get('/auth/google/status', googleAuthStatus);
router.get('/auth/google/start', googleAuthStart);
router.get('/auth/google/callback', googleAuthCallback);
router.post('/auth/google', googleAuthToken);

// Sincronización unificada (Web, PWA y APK)
router.get('/sync', authenticate, getSyncSnapshot);

// Perfil
router.get('/users/profile', authenticate, getProfile);
router.put('/users/profile', authenticate, updateProfile);
router.delete('/users/profile', authenticate, deleteAccount);

// Muro / Publicaciones
router.get('/feed', authenticate, getFeed);
router.post('/feed/post', authenticate, createPost);
router.put('/feed/post/:postId', authenticate, updatePost);
router.delete('/feed/post/:postId', authenticate, deletePost);
router.post('/feed/:postId/like', authenticate, togglePostLike);
router.post('/feed/:postId/save', authenticate, togglePostSave);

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
router.put('/rooms/:roomId', authenticate, updateRoom);
router.delete('/rooms/:roomId', authenticate, deleteRoom);
router.post('/rooms/:roomId/join', authenticate, joinRoom);
router.post('/rooms/:roomId/requests/:targetUserId', authenticate, respondRoomJoinRequest);
router.post('/rooms/:roomId/messages', authenticate, postRoomMessage);

// Chat e invitaciones internas
router.get('/chat/unread', authenticate, getUnreadChatsSummary);
router.get('/chat/:friendId', authenticate, getChatMessages);
router.post('/chat/:friendId', authenticate, sendChatMessage);

// Descarga directa de la app móvil
router.get('/download/android', downloadAndroidApk);

export default router;
