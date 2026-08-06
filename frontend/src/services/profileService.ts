import api from './api';
import { User } from '../hooks/useAuthStore';

export interface UserBook {
  id: number;
  userId: number;
  bookTitle: string;
  bookAuthor?: string | null;
  bookCoverUrl?: string | null;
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

  addBook: async (bookTitle: string, status: 'reading' | 'favorite' | 'read', bookAuthor?: string | null, bookCoverUrl?: string | null) => {
    const response = await api.post('/profile/books', { bookTitle, status, bookAuthor, bookCoverUrl });
    return response.data;
  },

  removeBook: async (bookId: number) => {
    const response = await api.delete(`/profile/books/${bookId}`);
    return response.data;
  }
};
