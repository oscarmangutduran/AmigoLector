import axios from 'axios';

export interface GoogleBook {
  id: string;
  title: string;
  authors?: string[];
  thumbnail?: string;
}

const API_KEY = 'AIzaSyD2SHs2DpmhAkCPJ8lRQhreB8h0G6qcKXc';

export const googleBooksService = {
  searchBooks: async (query: string): Promise<GoogleBook[]> => {
    if (!query.trim()) return [];
    try {
      const response = await axios.get(`https://www.googleapis.com/books/v1/volumes`, {
        params: {
          q: query,
          maxResults: 5,
          key: API_KEY,
        },
      });

      if (!response.data.items) return [];

      return response.data.items.map((item: any) => ({
        id: item.id,
        title: item.volumeInfo.title,
        authors: item.volumeInfo.authors,
        thumbnail: item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:'),
      }));
    } catch (error) {
      console.error('Error fetching Google Books:', error);
      return [];
    }
  },
};
