export type ReadingStatus = 'WANT_TO_READ' | 'READING' | 'COMPLETED' | 'ABANDONED';

export interface User {
  id: number;
  email: string;
  username: string;
  passwordHash: string;
  name: string;
  lastName?: string;
  location?: string;
  bio?: string;
  profilePhoto?: string;
  readingChallengeGoal: number;
  favoriteGenres: string[];
  resetCode?: string;
  resetExpires?: number;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  genre: string;
  coverUrl: string;
  pages: number;
  description?: string;
}

export interface UserBook {
  id: number;
  userId: number;
  bookId: number;
  status: ReadingStatus;
  progress: number;
  rating: number;
  book: Book;
}

export interface FriendRequest {
  id: number;
  fromUserId: number;
  toUserId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
}

export interface RoomMessage {
  id: number;
  roomId: number;
  userId: number;
  userName: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface ReadingRoom {
  id: number;
  name: string;
  description: string;
  isPrivate: boolean;
  chapterProgress: string;
  book: Book;
  creatorId: number;
  memberIds: number[];
  messages: RoomMessage[];
}

export interface DirectMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  roomInvite?: {
    roomId: number;
    roomName: string;
    bookTitle: string;
    coverUrl: string;
  };
  bookRecommendation?: {
    bookTitle: string;
    bookAuthor: string;
    coverUrl: string;
  };
  imageUrl?: string;
  fileAttachment?: {
    name: string;
    size: string;
    dataUrl?: string;
  };
  read?: boolean;
  createdAt: string;
}

export type ActivityType =
  | 'USER_POST'
  | 'BOOK_RECOMMENDATION'
  | 'BOOK_COMPLETED'
  | 'BOOK_READING'
  | 'BOOK_FAVORITE'
  | 'ROOM_JOINED';

export interface ActivityPost {
  id: number;
  userId: number;
  type: ActivityType;
  content: string;
  imageUrl?: string | null;
  book?: Book;
  room?: {
    id: number;
    name: string;
    chapterProgress: string;
    isPrivate: boolean;
    memberCount: number;
    book: Book;
  };
  progress?: number;
  rating?: number;
  likes: number;
  createdAt: string;
}
