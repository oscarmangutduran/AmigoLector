"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFriends = exports.rejectRequest = exports.acceptRequest = exports.getPendingRequests = exports.sendRequest = exports.searchUsers = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const searchUsers = async (req, res, next) => {
    try {
        const { q } = req.query;
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ error: 'No autorizado' });
        }
        if (!q || typeof q !== 'string') {
            return res.status(400).json({ error: 'Parámetro de búsqueda requerido' });
        }
        let searchConditions = [];
        if (q.startsWith('@')) {
            searchConditions = [
                { username: { contains: q } }
            ];
        }
        else {
            searchConditions = [
                { name: { contains: q } },
                { email: { contains: q } },
                { username: { contains: q } }
            ];
        }
        const users = await prisma.user.findMany({
            where: {
                id: { not: userId },
                OR: searchConditions
            },
            select: {
                id: true,
                name: true,
                lastName: true,
                username: true,
                email: true,
                profilePhoto: true
            },
            take: 10
        });
        res.status(200).json({ data: users });
    }
    catch (error) {
        next(error);
    }
};
exports.searchUsers = searchUsers;
const sendRequest = async (req, res, next) => {
    try {
        const { friendId } = req.body;
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        if (!friendId)
            return res.status(400).json({ error: 'friendId es requerido' });
        if (userId === friendId)
            return res.status(400).json({ error: 'No puedes enviarte una solicitud a ti mismo' });
        // Verificar si ya existe
        const existing = await prisma.friendship.findFirst({
            where: {
                OR: [
                    { userId, friendId },
                    { userId: friendId, friendId: userId }
                ]
            }
        });
        if (existing) {
            return res.status(400).json({ error: 'Ya existe una relación de amistad o solicitud pendiente' });
        }
        const request = await prisma.friendship.create({
            data: {
                userId,
                friendId,
                status: 'PENDING'
            }
        });
        res.status(201).json({ data: request, message: 'Solicitud enviada' });
    }
    catch (error) {
        next(error);
    }
};
exports.sendRequest = sendRequest;
const getPendingRequests = async (req, res, next) => {
    try {
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        const requests = await prisma.friendship.findMany({
            where: {
                friendId: userId,
                status: 'PENDING'
            },
            include: {
                user: {
                    select: { id: true, name: true, lastName: true, username: true, email: true, profilePhoto: true }
                }
            }
        });
        res.status(200).json({ data: requests });
    }
    catch (error) {
        next(error);
    }
};
exports.getPendingRequests = getPendingRequests;
const acceptRequest = async (req, res, next) => {
    try {
        const { requestId } = req.params;
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        const friendship = await prisma.friendship.findUnique({ where: { id: Number(requestId) } });
        if (!friendship || friendship.friendId !== userId) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }
        const updated = await prisma.friendship.update({
            where: { id: Number(requestId) },
            data: { status: 'ACCEPTED' }
        });
        // Registrar actividad para ambos usuarios
        await prisma.activity.createMany({
            data: [
                { userId, type: 'FRIEND_ADDED', friendId: friendship.userId },
                { userId: friendship.userId, type: 'FRIEND_ADDED', friendId: userId }
            ]
        });
        res.status(200).json({ data: updated, message: 'Solicitud aceptada' });
    }
    catch (error) {
        next(error);
    }
};
exports.acceptRequest = acceptRequest;
const rejectRequest = async (req, res, next) => {
    try {
        const { requestId } = req.params;
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        const friendship = await prisma.friendship.findUnique({ where: { id: Number(requestId) } });
        if (!friendship || friendship.friendId !== userId) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }
        await prisma.friendship.delete({
            where: { id: Number(requestId) }
        });
        res.status(200).json({ message: 'Solicitud rechazada' });
    }
    catch (error) {
        next(error);
    }
};
exports.rejectRequest = rejectRequest;
const getFriends = async (req, res, next) => {
    try {
        const userId = req.userId;
        if (!userId)
            return res.status(401).json({ error: 'No autorizado' });
        const friendships = await prisma.friendship.findMany({
            where: {
                status: 'ACCEPTED',
                OR: [
                    { userId },
                    { friendId: userId }
                ]
            },
            include: {
                user: { select: { id: true, name: true, lastName: true, username: true, email: true, profilePhoto: true } },
                friend: { select: { id: true, name: true, lastName: true, username: true, email: true, profilePhoto: true } }
            }
        });
        // Mapear para devolver solo la información del amigo
        const friends = friendships.map(f => {
            if (f.userId === userId)
                return f.friend;
            return f.user;
        });
        res.status(200).json({ data: friends });
    }
    catch (error) {
        next(error);
    }
};
exports.getFriends = getFriends;
