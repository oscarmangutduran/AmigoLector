import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../models/prisma';

// 1. Crear una nueva sala
export const createRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const { name, description, bookId, invitedUserIds } = req.body;

    if (!name) {
      res.status(400).json({ success: false, error: 'El nombre de la sala es obligatorio' });
      return;
    }

    // Usar transacción para crear la sala y agregar al creador como miembro al mismo tiempo
    const newRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.readingRoom.create({
        data: {
          name,
          description,
          bookId: bookId ? parseInt(bookId) : null,
          creatorId: userId,
        }
      });

      await tx.roomMember.create({
        data: {
          roomId: room.id,
          userId: userId,
        }
      });
      
      // Registrar actividad
      await tx.activity.create({
        data: {
          userId,
          type: 'ROOM_JOINED',
          roomId: room.id
        }
      });

      // Crear invitaciones iniciales si se seleccionaron usuarios
      if (Array.isArray(invitedUserIds) && invitedUserIds.length > 0) {
        for (const targetId of invitedUserIds) {
          const recId = parseInt(targetId);
          if (recId && recId !== userId) {
            await tx.roomInvitation.create({
              data: {
                roomId: room.id,
                senderId: userId,
                receiverId: recId,
                status: 'PENDING'
              }
            });
          }
        }
      }

      return room;
    });

    res.status(201).json({ success: true, data: newRoom });
  } catch (error) {
    next(error);
  }
};

// 2. Obtener las salas de las que el usuario es miembro
export const getMyRooms = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const memberships = await prisma.roomMember.findMany({
      where: { userId },
      include: {
        room: {
          include: {
            book: true,
            _count: { select: { members: true } }
          }
        }
      }
    });

    const rooms = memberships.map(m => m.room);
    res.status(200).json({ success: true, data: rooms });
  } catch (error) {
    next(error);
  }
};

// 3. Obtener detalles de una sala
export const getRoomById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const roomId = parseInt(id);

    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    // Verificar que el usuario sea miembro de la sala
    const membership = await prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } }
    });

    if (!membership) {
      res.status(403).json({ success: false, error: 'No eres miembro de esta sala' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({
      where: { id: roomId },
      include: {
        book: true,
        creator: { select: { id: true, name: true, username: true, profilePhoto: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, username: true, profilePhoto: true } }
          }
        },
        invitations: {
          where: { status: 'PENDING' },
          select: { id: true, receiverId: true, status: true }
        }
      }
    });

    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }

    res.status(200).json({ 
      success: true, 
      data: {
        ...room,
        isCreator: room.creatorId === userId
      }
    });
  } catch (error) {
    next(error);
  }
};

// 4. Invitar a un amigo (o múltiples) a la sala
export const inviteToRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const senderId = req.userId;
    const { id } = req.params; // roomId
    const roomId = parseInt(id);
    const { receiverId, receiverIds } = req.body;

    if (!senderId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    // Verificar que el que invita esté en la sala
    const senderMembership = await prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId: senderId } }
    });

    if (!senderMembership) {
      res.status(403).json({ success: false, error: 'Debes ser miembro de la sala para invitar' });
      return;
    }

    const idsToInvite: number[] = [];
    if (receiverId) idsToInvite.push(parseInt(receiverId));
    if (Array.isArray(receiverIds)) {
      receiverIds.forEach(rid => {
        const parsed = parseInt(rid);
        if (parsed && !idsToInvite.includes(parsed)) idsToInvite.push(parsed);
      });
    }

    if (idsToInvite.length === 0) {
      res.status(400).json({ success: false, error: 'Se requiere al menos un usuario para invitar' });
      return;
    }

    const results = [];
    for (const recId of idsToInvite) {
      // Verificar si ya es miembro
      const receiverMembership = await prisma.roomMember.findUnique({
        where: { roomId_userId: { roomId, userId: recId } }
      });
      if (receiverMembership) continue;

      // Verificar si ya hay invitación
      const existingInvite = await prisma.roomInvitation.findUnique({
        where: { roomId_receiverId: { roomId, receiverId: recId } }
      });

      if (existingInvite) {
        if (existingInvite.status === 'PENDING') {
          continue;
        } else {
          const updated = await prisma.roomInvitation.update({
            where: { id: existingInvite.id },
            data: { status: 'PENDING', senderId }
          });
          results.push(updated);
        }
      } else {
        const created = await prisma.roomInvitation.create({
          data: {
            roomId,
            senderId,
            receiverId: recId
          }
        });
        results.push(created);
      }
    }

    res.status(200).json({ 
      success: true, 
      message: `Se enviaron ${results.length} invitación(es) con éxito.`,
      data: results 
    });
  } catch (error) {
    next(error);
  }
};

// 5. Ver invitaciones pendientes (recibidas)
export const getMyInvitations = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const invitations = await prisma.roomInvitation.findMany({
      where: { receiverId: userId, status: 'PENDING' },
      include: {
        room: { include: { book: true } },
        sender: { select: { id: true, name: true, username: true, profilePhoto: true } }
      }
    });

    res.status(200).json({ success: true, data: invitations });
  } catch (error) {
    next(error);
  }
};

// 6. Aceptar o Rechazar invitación
export const respondToInvitation = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    const { id } = req.params; // inviteId
    const { accept } = req.body; // boolean

    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const inviteId = parseInt(id);

    const invitation = await prisma.roomInvitation.findUnique({
      where: { id: inviteId }
    });

    if (!invitation || invitation.receiverId !== userId) {
      res.status(404).json({ success: false, error: 'Invitación no encontrada' });
      return;
    }

    if (invitation.status !== 'PENDING') {
      res.status(400).json({ success: false, error: 'La invitación ya fue procesada' });
      return;
    }

    if (accept) {
      await prisma.$transaction(async (tx) => {
        await tx.roomInvitation.update({
          where: { id: inviteId },
          data: { status: 'ACCEPTED' }
        });
        // Si no está ya, lo agregamos
        const existingMember = await tx.roomMember.findUnique({
          where: { roomId_userId: { roomId: invitation.roomId, userId } }
        });
        if (!existingMember) {
          await tx.roomMember.create({
            data: { roomId: invitation.roomId, userId }
          });
          
          // Registrar actividad
          await tx.activity.create({
            data: {
              userId,
              type: 'ROOM_JOINED',
              roomId: invitation.roomId
            }
          });
        }
      });
      res.status(200).json({ success: true, message: 'Invitación aceptada. Te has unido a la sala.' });
    } else {
      await prisma.roomInvitation.update({
        where: { id: inviteId },
        data: { status: 'REJECTED' }
      });
      res.status(200).json({ success: true, message: 'Invitación rechazada.' });
    }
  } catch (error) {
    next(error);
  }
};

// 7. Eliminar una sala (solo creador)
export const deleteRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const roomId = parseInt(id);

    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({
      where: { id: roomId }
    });

    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }

    if (room.creatorId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el creador puede eliminar esta sala' });
      return;
    }

    // Transacción para garantizar que todas las tablas relacionadas se limpian limpiamente
    await prisma.$transaction(async (tx) => {
      await tx.activity.deleteMany({ where: { roomId } });
      await tx.roomInvitation.deleteMany({ where: { roomId } });
      await tx.roomMember.deleteMany({ where: { roomId } });
      await tx.readingRoom.delete({ where: { id: roomId } });
    });

    res.status(200).json({ success: true, message: 'Sala eliminada exitosamente' });
  } catch (error) {
    next(error);
  }
};

// 8. Salir o abandonar una sala (para miembros)
export const leaveRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const roomId = parseInt(id);

    if (!userId) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const membership = await prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } }
    });

    if (!membership) {
      res.status(404).json({ success: false, error: 'No eres miembro de esta sala' });
      return;
    }

    await prisma.roomMember.delete({
      where: { roomId_userId: { roomId, userId } }
    });

    res.status(200).json({ success: true, message: 'Has salido de la sala exitosamente' });
  } catch (error) {
    next(error);
  }
};
