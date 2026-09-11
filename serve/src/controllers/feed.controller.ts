import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../models/prisma';

export const getFeed = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    // 1. Obtener los IDs de los amigos del usuario
    const friendships = await prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { userId },
          { friendId: userId }
        ]
      }
    });

    const friendIds = friendships.map(f => f.userId === userId ? f.friendId : f.userId);
    
    // Opcional: Incluir las actividades del propio usuario en el muro
    // friendIds.push(userId);

    if (friendIds.length === 0) {
      res.status(200).json({ success: true, data: [] });
      return;
    }

    // 2. Buscar las actividades recientes de esos amigos
    const activities = await prisma.activity.findMany({
      where: {
        userId: { in: friendIds }
      },
      include: {
        user: { select: { id: true, name: true, username: true, profilePhoto: true } },
        friend: { select: { id: true, name: true, username: true, profilePhoto: true } },
        room: { select: { id: true, name: true } },
        book: { select: { id: true, title: true, author: true, coverUrl: true } }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 50 // Límite de actividades a cargar
    });

    res.status(200).json({
      success: true,
      data: activities
    });
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    const { content, imageUrl } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    if (!content && !imageUrl) {
      res.status(400).json({ success: false, error: 'La publicación debe tener texto o una imagen.' });
      return;
    }

    // @ts-ignore
    const newPost = await prisma.activity.create({
      data: {
        userId,
        type: 'USER_POST', // Using standard string since enum might not be generated yet
        content: content || null,
        imageUrl: imageUrl || null
      }
    });

    res.status(201).json({
      success: true,
      data: newPost
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error al crear la publicación.' });
  }
};
