import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../models/prisma';

export const getProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        lastName: true,
        bio: true,
        readingChallengeGoal: true,
        favoriteGenres: true,
        profilePhoto: true,
        userBooks: {
          include: {
            book: true
          }
        }
      }
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }

    const userBooksCompleted = await prisma.userBook.findMany({
      where: {
        userId,
        status: 'COMPLETED'
      },
      include: {
        book: {
          select: { pages: true }
        }
      }
    });

    const booksRead = userBooksCompleted.length;
    const pagesRead = userBooksCompleted.reduce((acc, ub) => acc + (ub.book.pages || 0), 0);

    const uploadedImages = await prisma.activity.findMany({
      where: {
        userId,
        imageUrl: { not: null }
      },
      select: {
        id: true,
        imageUrl: true,
        content: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.status(200).json({
      success: true,
      data: {
        ...user,
        booksRead,
        pagesRead,
        uploadedImages
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const { name, bio, readingChallengeGoal, favoriteGenres, profilePhoto } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        bio,
        readingChallengeGoal: readingChallengeGoal ? parseInt(readingChallengeGoal) : undefined,
        favoriteGenres,
        ...(profilePhoto && { profilePhoto })
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        lastName: true,
        bio: true,
        readingChallengeGoal: true,
        favoriteGenres: true,
        profilePhoto: true,
      }
    });

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

export const getNotificationCount = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const pendingFriends = await prisma.friendship.count({
      where: { friendId: userId, status: 'PENDING' }
    });

    const pendingRooms = await prisma.roomInvitation.count({
      where: { receiverId: userId, status: 'PENDING' }
    });

    const unreadMessages = await prisma.message.count({
      where: { receiverId: userId, isRead: false }
    });

    res.status(200).json({
      success: true,
      data: {
        total: pendingFriends + pendingRooms + unreadMessages,
        friends: pendingFriends,
        rooms: pendingRooms,
        messages: unreadMessages
      }
    });
  } catch (error) {
    next(error);
  }
};
