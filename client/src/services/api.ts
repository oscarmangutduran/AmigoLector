import { Platform } from 'react-native';

export const API_ORIGIN = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000'
).replace(/\/+$/, '');
const API_BASE = `${API_ORIGIN}/api`;

export function getGoogleAuthStartUrl(origin: string): string {
  return `${API_BASE}/auth/google/start?origin=${encodeURIComponent(origin)}`;
}
let memoryToken: string | null = null;

export function getToken(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem('userToken') || memoryToken;
  }
  return memoryToken;
}

export function setToken(token: string | null): void {
  memoryToken = token;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (token) window.localStorage.setItem('userToken', token);
    else window.localStorage.removeItem('userToken');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Error en la petición');
  }
  return json.data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, username: string, email: string, password: string) =>
    request<{ token: string; user: any; emailSent?: boolean }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, username, email, password }),
    }),
  forgotPassword: (email: string) =>
    request<{ emailSent: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (email: string, code: string, newPassword: string) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    }),
  googleAuth: (payload: { idToken?: string; accessToken?: string }) =>
    request<{ token: string; user: any }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getProfile: () => request<any>('/users/profile'),
  updateProfile: (data: any) =>
    request<any>('/users/profile', { method: 'PUT', body: JSON.stringify(data) }),
  getFeed: () => request<any[]>('/feed'),
  createPost: (data: { content: string; imageUrl?: string | null; bookId?: number; rating?: number }) =>
    request<any>('/feed/post', { method: 'POST', body: JSON.stringify(data) }),
  getBooks: () => request<any[]>('/books'),
  addBook: (data: any) =>
    request<any>('/books', { method: 'POST', body: JSON.stringify(data) }),
  updateBook: (id: number, data: any) =>
    request<any>(`/books/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBook: (id: number) =>
    request<any>(`/books/${id}`, { method: 'DELETE' }),
  getFriends: () => request<any>('/friends'),
  respondFriendRequest: (id: number, accept: boolean) =>
    request<any>(`/friends/request/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ accept }),
    }),
  sendFriendRequest: (toUserId: number) =>
    request<any>('/friends/request', {
      method: 'POST',
      body: JSON.stringify({ toUserId }),
    }),
  removeFriend: (friendId: number) =>
    request<any>(`/friends/${friendId}`, { method: 'DELETE' }),
  getRooms: () => request<any[]>('/rooms'),
  createRoom: (data: any) =>
    request<any>('/rooms', { method: 'POST', body: JSON.stringify(data) }),
  postRoomMessage: (roomId: number, content: string) =>
    request<any>(`/rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  getChatUnread: () =>
    request<{
      unreadChatsCount: number;
      unreadByFriend: Record<number, number>;
      lastMessageByFriend: Record<number, { content: string; createdAt: string }>;
    }>('/chat/unread'),
  getChat: (friendId: number) => request<any[]>(`/chat/${friendId}`),
  sendChat: (
    friendId: number,
    data: {
      content?: string;
      roomId?: number;
      bookId?: number;
      imageUrl?: string;
      fileAttachment?: { name: string; size: string; dataUrl?: string };
    }
  ) =>
    request<any>(`/chat/${friendId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
