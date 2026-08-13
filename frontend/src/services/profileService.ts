import api from './api';
import { UserData } from './authService';

export interface UserBook {
  id: number;
  userId: number;
  bookTitle: string;
  bookAuthor?: string | null;
  bookCoverUrl?: string | null;
  status: 'reading' | 'read';
  isFavorite: boolean;
}

export interface ProfileData {
  user: UserData;
  books: UserBook[];
  friendsCount: number;
}

export const profileService = {
  getProfile: async (): Promise<ProfileData> => {
    const response = await api.get('/profile');
    return response.data;
  },

  addBook: async (bookTitle: string, status: 'reading' | 'read', isFavorite: boolean, bookAuthor?: string | null, bookCoverUrl?: string | null) => {
    const response = await api.post('/profile/books', { bookTitle, status, isFavorite, bookAuthor, bookCoverUrl });
    return response.data;
  },

  removeBook: async (bookId: number) => {
    const response = await api.delete(`/profile/books/${bookId}`);
    return response.data;
  },

  deleteAccount: async () => {
    const response = await api.delete('/profile');
    return response.data;
  }
};
