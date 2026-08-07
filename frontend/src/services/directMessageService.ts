import api from './api';

export interface UserBasicInfo {
  id: number;
  name: string;
  profilePicture: string | null;
}

export interface DirectMessageData {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  createdAt: string;
  sender?: UserBasicInfo;
}

class DirectMessageService {
  async getMessages(friendId: number): Promise<DirectMessageData[]> {
    const response = await api.get(`/direct-messages/${friendId}`);
    return response.data;
  }
}

export const directMessageService = new DirectMessageService();
