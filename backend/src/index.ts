import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { setupChatSockets } from './sockets/chat.socket';

import authRoutes from './routes/auth.routes';
import friendRoutes from './routes/friend.routes';
import roomRoutes from './routes/room.routes';
import profileRoutes from './routes/profile.routes';
import bookRoutes from './routes/book.routes';
import directMessageRoutes from './routes/directMessage.routes';
import sequelize from './config/database';
import './models/DirectMessage'; // Ensure model is loaded for sync

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/direct-messages', directMessageRoutes);

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'AmigoLector API is running' });
});



sequelize.sync().then(() => {
  console.log('✅ Database connected and synced');
  
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
    }
  });

  setupChatSockets(io);

  httpServer.listen(port, () => {
    console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
  });
}).catch((error) => {
  console.error('❌ Database connection failed', error);
});
