import api from './api';


export interface UserBook {
  id: number;
  userId: number;
  bookTitle: string;
  bookAuthor?: string | null;
  bookCoverUrl?: string | null;
  status: 'reading' | 'read';
  isFavorite: boolean;
}

export const bookService = {
  getMyBooks: async (): Promise<UserBook[]> => {
    const response = await api.get('/books');
    return response.data;
  },

  addBook: async (bookTitle: string, status: 'reading' | 'read', isFavorite: boolean, bookAuthor?: string | null, bookCoverUrl?: string | null) => {
    const response = await api.post('/books', { bookTitle, status, isFavorite, bookAuthor, bookCoverUrl });
    return response.data;
  },

  removeBook: async (bookId: number) => {
    const response = await api.delete(`/books/${bookId}`);
    return response.data;
  }
};
