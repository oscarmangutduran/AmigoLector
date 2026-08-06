import api from './api';

export interface RoomData {
  id: number;
  name: string;
  bookTitle: string;
  bookAuthor?: string | null;
  bookCoverUrl?: string | null;
  isPrivate: boolean;
  creatorId: number;
  createdAt: string;
}

export interface MessageData {
  id: number;
  roomId: number;
  senderId: number;
  content: string;
  createdAt: string;
  sender?: {
    id: number;
    name: string;
  };
}

export const roomService = {
  getPublicRooms: async (): Promise<RoomData[]> => {
    const response = await api.get<RoomData[]>('/rooms/public');
    return response.data;
  },

  createRoom: async (name: string, bookTitle: string, isPrivate: boolean, bookAuthor?: string | null, bookCoverUrl?: string | null): Promise<RoomData> => {
    const response = await api.post('/rooms', { name, bookTitle, isPrivate, bookAuthor, bookCoverUrl });
    return response.data.room;
  },

  joinRoom: async (roomId: number): Promise<void> => {
    await api.post(`/rooms/${roomId}/join`);
  },

  getRoomMessages: async (roomId: number): Promise<MessageData[]> => {
    const response = await api.get<MessageData[]>(`/rooms/${roomId}/messages`);
    return response.data;
  }
};
