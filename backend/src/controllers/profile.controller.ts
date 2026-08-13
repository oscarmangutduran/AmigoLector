import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/User';
import Friendship from '../models/Friendship';
import { sendDeleteAccountEmail } from '../utils/email';

export const getUserProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'email', 'nickname', 'profilePicture', 'bookPreferences', 'pin']
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Contar amigos (donde el usuario es sender o receiver y status es accepted)
    const { Op } = require('sequelize');
    const friendsCount = await Friendship.count({
      where: {
        [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        status: 'accepted'
      }
    });

    res.json({
      user,
      friendsCount
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile', error });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { profilePicture, bookPreferences } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (profilePicture !== undefined) {
      user.profilePicture = profilePicture;
    }
    
    if (bookPreferences !== undefined) {
      user.bookPreferences = bookPreferences;
    }

    await user.save();
    
    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Error updating profile', error });
  }
};



export const deleteAccount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const user = await User.findByPk(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const { email, name } = user;

    // Delete user from database
    await user.destroy();

    // Send confirmation email asynchronously
    sendDeleteAccountEmail(email, name).catch((err) => {
      console.error('Failed to send delete account email:', err);
    });

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ message: 'Error deleting account', error });
  }
};
