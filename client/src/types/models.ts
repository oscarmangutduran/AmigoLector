export type ReadingStatus = 'WANT_TO_READ' | 'READING' | 'COMPLETED' | 'ABANDONED';

export interface Book {
  id: number;
  title: string;
  author: string;
  genre?: string;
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

export interface UploadedImage {
  id: number;
  imageUrl: string;
  content?: string;
  createdAt: string;
}

export interface UserProfile {
  id: number;
  email: string;
  username: string;
  name: string;
  lastName?: string;
  location?: string;
  bio?: string;
  profilePhoto?: string;
  readingChallengeGoal: number;
  favoriteGenres: string[];
  booksRead: number;
  pagesRead: number;
  userBooks: UserBook[];
  uploadedImages: UploadedImage[];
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
  likedByMe?: boolean;
  savedByMe?: boolean;
  createdAt: string;
  user: {
    id: number;
    name: string;
    username: string;
    profilePhoto?: string;
  };
}

export interface FriendUser {
  id: number;
  name: string;
  lastName?: string;
  username: string;
  profilePhoto?: string;
  bio?: string;
  location?: string;
}

export interface PendingFriendRequest {
  id: number;
  fromUser: FriendUser;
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

export interface RoomJoinRequest {
  id: string;
  roomId: number;
  roomName: string;
  userId: number;
  userName: string;
  username: string;
  avatar: string;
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
  pendingMemberIds?: number[];
  messages: RoomMessage[];
}

export interface DirectMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  imageUrl?: string;
  fileAttachment?: {
    name: string;
    size: string;
    dataUrl?: string;
    mimeType?: string;
    kind?: 'document' | 'audio';
    durationSec?: number;
  };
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
  createdAt: string;
}
