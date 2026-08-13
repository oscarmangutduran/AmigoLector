import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/User';
import UserBook from '../models/UserBook';
import Friendship from '../models/Friendship';
import { z } from 'zod';
import { sendDeleteAccountEmail } from '../utils/email';

export const getUserProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'email', 'nickname', 'profilePicture', 'pin']
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const books = await UserBook.findAll({ where: { userId } });
    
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
      books,
      friendsCount
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile', error });
  }
};

const bookSchema = z.object({
  bookTitle: z.string().min(1),
  bookAuthor: z.string().optional().nullable(),
  bookCoverUrl: z.string().optional().nullable(),
  status: z.enum(['reading', 'favorite', 'read']),
  isFavorite: z.boolean().optional(),
});

export const addBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { bookTitle, bookAuthor, bookCoverUrl, status, isFavorite } = bookSchema.parse(req.body);

    // Si ya lo tiene, actualizar estado
    const existing = await UserBook.findOne({ where: { userId, bookTitle } });
    if (existing) {
      existing.status = status;
      if (bookAuthor !== undefined) existing.bookAuthor = bookAuthor;
      if (bookCoverUrl !== undefined) existing.bookCoverUrl = bookCoverUrl;
      if (isFavorite !== undefined) existing.isFavorite = isFavorite;
      await existing.save();
      res.json({ message: 'Book updated', book: existing });
      return;
    }

    const newBook = await UserBook.create({ userId, bookTitle, bookAuthor, bookCoverUrl, status, isFavorite: isFavorite || false });
    res.status(201).json({ message: 'Book added', book: newBook });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
    } else {
      res.status(500).json({ message: 'Error adding book', error });
    }
  }
};

export const removeBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const bookId = Number(req.params.id);

    const book = await UserBook.findOne({ where: { id: bookId, userId } });
    if (!book) {
      res.status(404).json({ message: 'Book not found' });
      return;
    }

    await book.destroy();
    res.json({ message: 'Book removed' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing book', error });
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
