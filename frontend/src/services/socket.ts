import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Nota: 10.0.2.2 es para el emulador de Android
const SOCKET_URL = 'http://10.0.2.2:3000';

class SocketService {
  public socket: Socket | null = null;

  public async connect() {
    if (this.socket?.connected) return;
    
    const token = await AsyncStorage.getItem('userToken');
    if (!token) return;

    this.socket = io(SOCKET_URL, {
      auth: { token }
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message);
    });
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  public joinRoom(roomId: number) {
    if (this.socket) {
      this.socket.emit('joinRoom', roomId);
    }
  }

  public sendMessage(roomId: number, content: string) {
    if (this.socket) {
      this.socket.emit('sendMessage', { roomId, content });
    }
  }

  public onReceiveMessage(callback: (message: any) => void) {
    if (this.socket) {
      this.socket.on('receiveMessage', callback);
    }
  }

  public offReceiveMessage() {
    if (this.socket) {
      this.socket.off('receiveMessage');
    }
  }

  public sendDirectMessage(receiverId: number, content: string) {
    if (this.socket) {
      this.socket.emit('sendDirectMessage', { receiverId, content });
    }
  }

  public onReceiveDirectMessage(callback: (message: any) => void) {
    if (this.socket) {
      this.socket.on('receiveDirectMessage', callback);
    }
  }

  public offReceiveDirectMessage() {
    if (this.socket) {
      this.socket.off('receiveDirectMessage');
    }
  }
}

export const socketService = new SocketService();
