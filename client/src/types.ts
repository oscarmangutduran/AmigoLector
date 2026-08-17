export interface User {
  id?: string;
  name: string;
  avatar: string;
  handle?: string;
  bio?: string;
}

export interface Post {
  id: string;
  user: User;
  action: string;
  time: string;
  book?: {
    title: string;
    author: string;
    cover: string;
  };
  content?: string;
  image?: string;
  rating?: number;
  likes: number;
  comments: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover: string;
}

export interface CommunityData {
  requests: Array<{ id: string; name: string; mutual: string; avatar: string }>;
  readingNow: Array<{ id: string; name: string; action: string; bookTitle: string; bookAuthor: string; avatar: string }>;
  soulmates: Array<{ id: string; name: string; tags: string[]; quote: string; avatar: string }>;
}

export interface Room {
  id: string;
  title: string;
  category?: string;
  bookTitle?: string;
  bookAuthor?: string;
  activeMembers?: number;
  online?: number;
  description?: string;
  cover: string;
  avatars?: string[];
}

export interface Message {
  id: string;
  name: string;
  time: string;
  preview: string;
  avatar: string;
  unread?: boolean;
  isGroup?: boolean;
}

export interface ProfileData {
  name: string;
  handle: string;
  bio: string;
  avatar: string;
  stats: { books: number; pages: string };
  challenge: { current: number; target: number };
  genres: string[];
  bookshelf: string[];
}
