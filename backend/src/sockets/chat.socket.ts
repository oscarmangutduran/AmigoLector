import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/Message';
import DirectMessage from '../models/DirectMessage';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_123';

export const setupChatSockets = (io: Server) => {
  // Middleware para autenticar el socket
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: No token'));
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      (socket as any).userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as any).userId;
    console.log(`User ${userId} connected via socket: ${socket.id}`);
    
    // Unirse a la sala personal para DMs
    socket.join(`user_${userId}`);

    socket.on('joinRoom', (roomId: number) => {
      socket.join(`room_${roomId}`);
      console.log(`User ${userId} joined room_${roomId}`);
    });

    socket.on('sendMessage', async (data: { roomId: number; content: string }) => {
      try {
        // Guardar en la base de datos
        const message = await Message.create({
          roomId: data.roomId,
          senderId: userId,
          content: data.content,
        });

        // Emitir a los usuarios en la sala (incluido el sender)
        io.to(`room_${data.roomId}`).emit('receiveMessage', {
          id: message.id,
          roomId: message.roomId,
          senderId: message.senderId,
          content: message.content,
          createdAt: message.createdAt,
        });
      } catch (error) {
        console.error('Error saving message:', error);
      }
    });

    // Nuevo evento para Direct Messages
    socket.on('sendDirectMessage', async (data: { receiverId: number; content: string }) => {
      try {
        const message = await DirectMessage.create({
          senderId: userId,
          receiverId: data.receiverId,
          content: data.content,
        });

        const payload = {
          id: message.id,
          senderId: message.senderId,
          receiverId: message.receiverId,
          content: message.content,
          createdAt: message.createdAt,
        };

        // Emitir al destinatario y a sí mismo
        io.to(`user_${data.receiverId}`).emit('receiveDirectMessage', payload);
        io.to(`user_${userId}`).emit('receiveDirectMessage', payload);
      } catch (error) {
        console.error('Error saving direct message:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log(`User ${userId} disconnected`);
    });
  });
};
