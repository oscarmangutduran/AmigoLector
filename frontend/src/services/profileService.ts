import api from './api';
import { User } from '../hooks/useAuthStore';

export interface UserBook {
  id: number;
  userId: number;
  bookTitle: string;
  status: 'reading' | 'favorite' | 'read';
}

export interface ProfileData {
  user: User;
  books: UserBook[];
  friendsCount: number;
}

export const profileService = {
  getProfile: async (): Promise<ProfileData> => {
    const response = await api.get('/profile');
    return response.data;
  },

  addBook: async (bookTitle: string, status: 'reading' | 'favorite' | 'read') => {
    const response = await api.post('/profile/books', { bookTitle, status });
    return response.data;
  },

  removeBook: async (bookId: number) => {
    const response = await api.delete(`/profile/books/${bookId}`);
    return response.data;
  }
};
