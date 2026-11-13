"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotificationCount = exports.updateProfile = exports.getProfile = void 0;
const prisma_1 = __importDefault(require("../models/prisma"));
const getProfile = async (req, res, next) => {
    try {
        const userId = req.userId;
        if (!userId) {
            res.status(401).json({ success: false, error: 'No autorizado' });
            return;
        }
        const user = await prisma_1.default.user.findUnique({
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
        const userBooksCompleted = await prisma_1.default.userBook.findMany({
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
        const uploadedImages = await prisma_1.default.activity.findMany({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getProfile = getProfile;
const updateProfile = async (req, res, next) => {
    try {
        const userId = req.userId;
        if (!userId) {
            res.status(401).json({ success: false, error: 'No autorizado' });
            return;
        }
        const { name, bio, readingChallengeGoal, favoriteGenres, profilePhoto } = req.body;
        const updatedUser = await prisma_1.default.user.update({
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
    }
    catch (error) {
        next(error);
    }
};
exports.updateProfile = updateProfile;
const getNotificationCount = async (req, res, next) => {
    try {
        const userId = req.userId;
        if (!userId) {
            res.status(401).json({ success: false, error: 'No autorizado' });
            return;
        }
        const pendingFriends = await prisma_1.default.friendship.count({
            where: { friendId: userId, status: 'PENDING' }
        });
        const pendingRooms = await prisma_1.default.roomInvitation.count({
            where: { receiverId: userId, status: 'PENDING' }
        });
        const unreadMessages = await prisma_1.default.message.count({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getNotificationCount = getNotificationCount;
