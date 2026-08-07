import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import DirectMessage from '../models/DirectMessage';
import User from '../models/User';
import { Op } from 'sequelize';

export const getDirectMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const friendId = Number(req.params.friendId);

    const messages = await DirectMessage.findAll({
      where: {
        [Op.or]: [
          { senderId: userId, receiverId: friendId },
          { senderId: friendId, receiverId: userId },
        ],
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name', 'profilePicture'] },
      ],
      order: [['createdAt', 'ASC']],
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching direct messages', error });
  }
};
