import api from './api';

export interface UserData {
  id: number;
  email: string;
  name: string;
  lastName?: string;
  nickname?: string;
  profilePicture?: string;
  pin?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: UserData;
}

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', { email, password });
    return response.data;
  },
  
  register: async (name: string, lastName: string, nickname: string, email: string, password: string, profilePicture?: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', { name, lastName, nickname, email, password, profilePicture });
    return response.data;
  },

  googleLogin: async (email: string, name: string, googleId: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/google', { email, name, googleId });
    return response.data;
  },

  goodreadsLogin: async (email: string, name: string, goodreadsId: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/goodreads', { email, name, goodreadsId });
    return response.data;
  },

  forgotPassword: async (email: string): Promise<{ message: string; previewUrl?: string }> => {
    const response = await api.post<{ message: string; previewUrl?: string }>('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/reset-password', { token, newPassword });
    return response.data;
  }
};
