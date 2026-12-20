import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_STORAGE_KEY = 'userToken';

function resolveApiOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(window.location.origin)) {
      return window.location.origin.replace(/\/+$/, '');
    }
    return 'http://localhost:4000';
  }
  return 'https://amigolector.vercel.app';
}

export const API_ORIGIN = resolveApiOrigin();
const API_BASE = `${API_ORIGIN}/api`;

export function getGoogleAuthStartUrl(
  origin: string,
  mode: 'popup' | 'redirect' | 'mobile' = 'popup',
  mobileRedirect?: string
): string {
  const params = new URLSearchParams({ mode });
  if (origin) params.set('origin', origin);
  if (mobileRedirect) params.set('redirect', mobileRedirect);
  return `${API_BASE}/auth/google/start?${params.toString()}`;
}
let memoryToken: string | null = null;

export async function hydrateToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      memoryToken = window.localStorage.getItem(TOKEN_STORAGE_KEY) || memoryToken;
    }
    return memoryToken;
  }
  try {
    const stored = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
    if (stored) {
      memoryToken = stored;
    }
  } catch {
    // Fallback silencioso a memoria si SecureStore no está disponible
  }
  return memoryToken;
}

export function getToken(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || memoryToken;
  }
  return memoryToken;
}

export function setToken(token: string | null): void {
  memoryToken = token;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }
  if (Platform.OS !== 'web') {
    if (token) {
      SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token).catch(() => {});
    } else {
      SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY).catch(() => {});
    }
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const method = (options.method || 'GET').toUpperCase();
  const fullUrl =
    method === 'GET'
      ? `${API_BASE}${path}${path.includes('?') ? '&' : '?'}_ts=${Date.now()}`
      : `${API_BASE}${path}`;

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      ...options,
      cache: 'no-store',
      headers,
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica tu conexión a internet.',
      0
    );
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      setToken(null);
    }
    throw new ApiError(`Error del servidor (HTTP ${res.status})`, res.status);
  }

  if (!res.ok || !json?.success) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      setToken(null);
    }
    const detailMsg = Array.isArray(json?.details) && json.details[0]?.message ? `: ${json.details[0].message}` : '';
    throw new ApiError((json?.error || `Error en la petición (HTTP ${res.status})`) + detailMsg, res.status);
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
  getGoogleAuthStatus: () =>
    request<{
      configured: boolean;
      codeFlowConfigured: boolean;
      clientId: string | null;
      redirectUri: string;
    }>('/auth/google/status'),
  googleAuth: (payload: { idToken?: string; accessToken?: string }) =>
    request<{ token: string; user: any }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSync: (chatFriendId?: number | null) =>
    request<{
      syncedAt: string;
      profile: any;
      feed: any[];
      books: any[];
      friends: any[];
      pendingRequests: any[];
      discover: any[];
      rooms: any[];
      roomJoinRequests: Array<{
        id: string;
        roomId: number;
        roomName: string;
        userId: number;
        userName: string;
        username: string;
        avatar: string;
      }>;
      unreadChatsCount: number;
      unreadByFriend: Record<number, number>;
      lastMessageByFriend: Record<number, { content: string; createdAt: string }>;
      activeChatFriendId: number | null;
      activeChatMessages: any[] | null;
    }>(chatFriendId ? `/sync?chatFriendId=${chatFriendId}` : '/sync'),
  getProfile: () => request<any>('/users/profile'),
  updateProfile: (data: any) =>
    request<any>('/users/profile', { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: () =>
    request<{ deletedUserId: number; emailSent?: boolean; message: string }>('/users/profile', {
      method: 'DELETE',
    }),
  getFeed: () => request<any[]>('/feed'),
  createPost: (data: { content: string; imageUrl?: string | null; bookId?: number; rating?: number }) =>
    request<any>('/feed/post', { method: 'POST', body: JSON.stringify(data) }),
  updatePost: (postId: number, data: { content?: string; imageUrl?: string | null }) =>
    request<any>(`/feed/post/${postId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePost: (postId: number) =>
    request<{ deletedPostId: number }>(`/feed/post/${postId}`, { method: 'DELETE' }),
  togglePostLike: (postId: number) =>
    request<{ postId: number; likedByMe: boolean; likes: number }>(`/feed/${postId}/like`, {
      method: 'POST',
    }),
  togglePostSave: (postId: number) =>
    request<{ postId: number; savedByMe: boolean }>(`/feed/${postId}/save`, {
      method: 'POST',
    }),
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
  sendFriendRequest: (
    target: number | { toUserId?: number; username?: string; identifier?: string }
  ) =>
    request<{ status?: string; message?: string }>('/friends/request', {
      method: 'POST',
      body: JSON.stringify(typeof target === 'number' ? { toUserId: target } : target),
    }),
  removeFriend: (friendId: number) =>
    request<any>(`/friends/${friendId}`, { method: 'DELETE' }),
  getRooms: () => request<any[]>('/rooms'),
  createRoom: (data: any) =>
    request<any>('/rooms', { method: 'POST', body: JSON.stringify(data) }),
  updateRoom: (
    roomId: number,
    data: {
      name?: string;
      description?: string;
      bookTitle?: string;
      bookAuthor?: string;
      chapterProgress?: string;
      isPrivate?: boolean;
    }
  ) => request<any>(`/rooms/${roomId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoom: (roomId: number) =>
    request<{ deletedRoomId: number }>(`/rooms/${roomId}`, { method: 'DELETE' }),
  joinRoom: (roomId: number) =>
    request<{ status: 'MEMBER' | 'PENDING'; room: any }>(`/rooms/${roomId}/join`, {
      method: 'POST',
    }),
  respondRoomJoinRequest: (roomId: number, targetUserId: number, accept: boolean) =>
    request<any>(`/rooms/${roomId}/requests/${targetUserId}`, {
      method: 'POST',
      body: JSON.stringify({ accept }),
    }),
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
      fileAttachment?: {
        name: string;
        size: string;
        dataUrl?: string;
        mimeType?: string;
        kind?: 'document' | 'audio';
        durationSec?: number;
      };
    }
  ) =>
    request<any>(`/chat/${friendId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
