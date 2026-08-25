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

    // Contar los libros leídos este año (asumiendo estatus COMPLETED)
    // Se podría filtrar por createdAt o updatedAt del año actual, pero por ahora contamos todos los COMPLETED
    const booksRead = await prisma.userBook.count({
      where: {
        userId,
        status: 'COMPLETED'
      }
    });

    res.status(200).json({
      success: true,
      data: {
        ...user,
        booksRead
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
