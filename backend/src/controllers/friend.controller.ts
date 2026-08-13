import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/User';
import Friendship from '../models/Friendship';
import Recommendation from '../models/Recommendation';
import { Op } from 'sequelize';
import { z } from 'zod';

export const searchUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query = req.query.q as string;
    if (!query) {
      res.json([]);
      return;
    }

    const currentUserId = req.user?.id;

    const users = await User.findAll({
      where: {
        [Op.and]: [
          { id: { [Op.ne]: currentUserId } },
          {
            [Op.or]: [
              { name: { [Op.like]: `%${query}%` } },
              { email: { [Op.like]: `%${query}%` } },
              { pin: query.startsWith('#') ? query.toUpperCase() : `#${query.toUpperCase()}` }
            ],
          },
        ],
      },
      attributes: ['id', 'name', 'email', 'pin'],
      limit: 20,
    });

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error searching users', error });
  }
};

const friendRequestSchema = z.object({
  receiverId: z.number(),
});

export const sendFriendRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const senderId = req.user!.id;
    const { receiverId } = friendRequestSchema.parse(req.body);

    if (senderId === receiverId) {
      res.status(400).json({ message: 'No puedes enviarte una solicitud a ti mismo' });
      return;
    }

    const existingRequest = await Friendship.findOne({
      where: {
        [Op.or]: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId }
        ]
      }
    });

    if (existingRequest) {
      res.status(400).json({ message: 'Ya existe una solicitud o amistad con este usuario' });
      return;
    }

    const friendship = await Friendship.create({
      senderId,
      receiverId,
      status: 'pending'
    });

    res.status(201).json({ message: 'Solicitud enviada con éxito', friendship });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
    } else {
      res.status(500).json({ message: 'Error sending request', error });
    }
  }
};

export const acceptFriendRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const receiverId = req.user!.id;
    const senderId = Number(req.params.senderId);

    const friendship = await Friendship.findOne({
      where: { senderId, receiverId, status: 'pending' }
    });

    if (!friendship) {
      res.status(404).json({ message: 'Solicitud no encontrada' });
      return;
    }

    friendship.status = 'accepted';
    await friendship.save();

    res.json({ message: 'Solicitud aceptada', friendship });
  } catch (error) {
    res.status(500).json({ message: 'Error accepting request', error });
  }
};

export const rejectFriendRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const receiverId = req.user!.id;
    const senderId = Number(req.params.senderId);

    const friendship = await Friendship.findOne({
      where: { senderId, receiverId, status: 'pending' }
    });

    if (!friendship) {
      res.status(404).json({ message: 'Solicitud no encontrada' });
      return;
    }

    friendship.status = 'rejected';
    await friendship.save();

    res.json({ message: 'Solicitud rechazada' });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting request', error });
  }
};

export const removeFriend = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const friendId = Number(req.params.friendId);

    const friendship = await Friendship.findOne({
      where: {
        [Op.or]: [
          { senderId: userId, receiverId: friendId },
          { senderId: friendId, receiverId: userId }
        ],
        status: 'accepted'
      }
    });

    if (!friendship) {
      res.status(404).json({ message: 'Amistad no encontrada' });
      return;
    }

    await friendship.destroy();
    res.json({ message: 'Amigo eliminado con éxito' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing friend', error });
  }
};

const recommendationSchema = z.object({
  receiverId: z.number(),
  bookTitle: z.string().min(1),
  message: z.string().optional(),
});

export const sendRecommendation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const senderId = req.user!.id;
    const { receiverId, bookTitle, message } = recommendationSchema.parse(req.body);

    const recommendation = await Recommendation.create({
      senderId,
      receiverId,
      bookTitle,
      message,
      type: 'recommendation'
    });

    res.status(201).json({ message: 'Recomendación enviada', recommendation });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
    } else {
      res.status(500).json({ message: 'Error sending recommendation', error });
    }
  }
};

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const recommendations = await Recommendation.findAll({
      where: { receiverId: userId },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'nickname'] }],
      order: [['createdAt', 'DESC']]
    });

    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notifications', error });
  }
};

export const getFriendsAndRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    // Obtener amigos (solicitudes aceptadas donde soy sender o receiver)
    const friendships = await Friendship.findAll({
      where: {
        [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        status: 'accepted'
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'receiver', attributes: ['id', 'name', 'email'] }
      ]
    });

    const friends = friendships.map(f => {
      return f.senderId === userId ? (f as any).receiver : (f as any).sender;
    });

    // Obtener solicitudes pendientes que he recibido
    const pendingRequests = await Friendship.findAll({
      where: { receiverId: userId, status: 'pending' },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'email'] }]
    });

    res.json({ friends, pendingRequests: pendingRequests.map(r => ({ friendshipId: r.id, sender: (r as any).sender })) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching friends', error });
  }
};
