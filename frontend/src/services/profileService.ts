import api from './api';
import { UserData } from './authService';

export interface ProfileData {
  user: UserData;
  friendsCount: number;
}

export const profileService = {
  getProfile: async (): Promise<ProfileData> => {
    const response = await api.get('/profile');
    return response.data;
  },

  updateProfile: async (data: { profilePicture?: string; bookPreferences?: string }): Promise<{ message: string; user: UserData }> => {
    const response = await api.put('/profile', data);
    return response.data;
  },

  deleteAccount: async () => {
    const response = await api.delete('/profile');
    return response.data;
  }
};
