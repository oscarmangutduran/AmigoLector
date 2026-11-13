"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMessages = exports.sendMessage = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const sendMessage = async (req, res, next) => {
    try {
        const { receiverId, content } = req.body;
        const senderId = req.userId;
        if (!senderId)
            return res.status(401).json({ error: 'No autorizado' });
        if (!receiverId || !content)
            return res.status(400).json({ error: 'receiverId y content son requeridos' });
        // Verificar si son amigos
        const friendship = await prisma.friendship.findFirst({
            where: {
                status: 'ACCEPTED',
                OR: [
                    { userId: senderId, friendId: receiverId },
                    { userId: receiverId, friendId: senderId }
                ]
            }
        });
        if (!friendship) {
            return res.status(403).json({ error: 'Solo puedes enviar mensajes a tus amigos' });
        }
        const message = await prisma.message.create({
            data: {
                senderId,
                receiverId,
                content
            }
        });
        res.status(201).json({ data: message });
    }
    catch (error) {
        next(error);
    }
};
exports.sendMessage = sendMessage;
const getMessages = async (req, res, next) => {
    try {
        const { friendId } = req.params;
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        if (!friendId)
            return res.status(400).json({ error: 'friendId es requerido' });
        const messages = await prisma.message.findMany({
            where: {
                OR: [
                    { senderId: userId, receiverId: Number(friendId) },
                    { senderId: Number(friendId), receiverId: userId }
                ]
            },
            orderBy: {
                createdAt: 'asc'
            }
        });
        // Marcar como leídos los que recibí de este amigo y no están leídos (opcional, pero buena práctica)
        await prisma.message.updateMany({
            where: {
                receiverId: userId,
                senderId: Number(friendId),
                isRead: false
            },
            data: { isRead: true }
        });
        res.status(200).json({ data: messages });
    }
    catch (error) {
        next(error);
    }
};
exports.getMessages = getMessages;
