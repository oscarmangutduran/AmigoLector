import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import Room from '../models/Room';
import RoomMember from '../models/RoomMember';
import Message from '../models/Message';
import User from '../models/User';
import { z } from 'zod';

const createRoomSchema = z.object({
  name: z.string().min(3),
  bookTitle: z.string().min(1),
  bookAuthor: z.string().optional().nullable(),
  bookCoverUrl: z.string().optional().nullable(),
  isPrivate: z.boolean().default(false),
});

export const createRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const creatorId = req.user!.id;
    const { name, bookTitle, bookAuthor, bookCoverUrl, isPrivate } = createRoomSchema.parse(req.body);

    const room = await Room.create({
      name,
      bookTitle,
      bookAuthor,
      bookCoverUrl,
      isPrivate,
      creatorId,
    });

    await RoomMember.create({
      roomId: room.id,
      userId: creatorId,
    });

    res.status(201).json({ message: 'Sala creada con éxito', room });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
    } else {
      res.status(500).json({ message: 'Error creating room', error });
    }
  }
};

export const getPublicRooms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rooms = await Room.findAll({
      where: { isPrivate: false },
      include: [{ model: User, as: 'creator', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching rooms', error });
  }
};

export const getMyRooms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const memberships = await RoomMember.findAll({
      where: { userId },
      include: [{
        model: Room,
        as: 'room',
        include: [{ model: User, as: 'creator', attributes: ['name'] }]
      }]
    });
    
    const rooms = memberships.map(m => (m as any).room);
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching my rooms', error });
  }
};

export const joinRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const roomId = Number(req.params.id);

    const room = await Room.findByPk(roomId);
    if (!room) {
      res.status(404).json({ message: 'Sala no encontrada' });
      return;
    }

    if (room.isPrivate && room.creatorId !== userId) {
      // Para simplificar: en una app real habría invitaciones.
      // Aquí, si es privada y no eres el creador, no puedes entrar libremente.
      res.status(403).json({ message: 'No puedes unirte a una sala privada' });
      return;
    }

    const existingMember = await RoomMember.findOne({ where: { roomId, userId } });
    if (!existingMember) {
      await RoomMember.create({ roomId, userId });
    }

    res.json({ message: 'Te has unido a la sala', room });
  } catch (error) {
    res.status(500).json({ message: 'Error joining room', error });
  }
};

export const getRoomMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roomId = Number(req.params.id);
    const messages = await Message.findAll({
      where: { roomId },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name'] }],
      order: [['createdAt', 'ASC']]
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching messages', error });
  }
};
