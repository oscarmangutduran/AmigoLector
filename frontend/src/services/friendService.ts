import api from './api';
import { UserData } from './authService';

export interface FriendshipData {
  friendshipId: number;
  sender: UserData;
}

export interface FriendsListResponse {
  friends: UserData[];
  pendingRequests: FriendshipData[];
}

export interface RecommendationData {
  id: number;
  senderId: number;
  receiverId: number;
  bookTitle: string;
  message?: string;
  type: 'recommendation' | 'room_invite';
  isRead: boolean;
  createdAt: string;
  sender?: UserData;
}

export const friendService = {
  searchUsers: async (query: string): Promise<UserData[]> => {
    const response = await api.get<UserData[]>(`/friends/search?q=${query}`);
    return response.data;
  },

  sendRequest: async (receiverId: number): Promise<void> => {
    await api.post('/friends/request', { receiverId });
  },

  acceptRequest: async (senderId: number): Promise<void> => {
    await api.put(`/friends/accept/${senderId}`);
  },

  getList: async (): Promise<FriendsListResponse> => {
    const response = await api.get<FriendsListResponse>('/friends/list');
    return response.data;
  },

  sendRecommendation: async (receiverId: number, bookTitle: string, message?: string) => {
    const response = await api.post('/friends/recommendations', { receiverId, bookTitle, message });
    return response.data;
  },

  getNotifications: async (): Promise<RecommendationData[]> => {
    const response = await api.get<RecommendationData[]>('/friends/notifications');
    return response.data;
  }
};
