"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeBookFromCollection = exports.updateUserBookStatus = exports.addBookToCollection = exports.getUserBooks = void 0;
const prisma_1 = __importDefault(require("../models/prisma"));
const getUserBooks = async (userId) => {
    return await prisma_1.default.userBook.findMany({
        where: { userId },
        include: {
            book: true,
        },
        orderBy: {
            updatedAt: 'desc',
        },
    });
};
exports.getUserBooks = getUserBooks;
const addBookToCollection = async (userId, bookData, status, progress, rating) => {
    // 1. Verificar si el libro ya existe en nuestra base de datos (por título y autor, en un escenario real se usaría ISBN u otro ID)
    let book = await prisma_1.default.book.findFirst({
        where: {
            title: bookData.title,
            author: bookData.author,
        },
    });
    // 2. Si no existe, crearlo
    if (!book) {
        book = await prisma_1.default.book.create({
            data: {
                title: bookData.title,
                author: bookData.author,
                coverUrl: bookData.coverUrl,
                description: bookData.description,
                pages: bookData.pages || 0,
            },
        });
    }
    else if (!book.pages && bookData.pages) {
        // Si el libro ya existía pero no tenía páginas registradas, las actualizamos
        book = await prisma_1.default.book.update({
            where: { id: book.id },
            data: { pages: bookData.pages }
        });
    }
    // 3. Crear o actualizar la relación UserBook
    const userBook = await prisma_1.default.userBook.upsert({
        where: {
            userId_bookId: {
                userId,
                bookId: book.id,
            },
        },
        update: {
            status,
            progress,
            rating,
        },
        create: {
            userId,
            bookId: book.id,
            status,
            progress,
            rating,
        },
        include: {
            book: true,
        },
    });
    // 4. Registrar actividad
    if (status === 'READING') {
        await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_STARTED', bookId: book.id } });
    }
    else if (status === 'COMPLETED') {
        await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_COMPLETED', bookId: book.id } });
    }
    if (rating && rating > 0) {
        await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_RATED', bookId: book.id, rating } });
    }
    return userBook;
};
exports.addBookToCollection = addBookToCollection;
const updateUserBookStatus = async (userId, userBookId, data) => {
    // Verificar que el registro pertenece al usuario
    const existing = await prisma_1.default.userBook.findUnique({
        where: { id: userBookId },
    });
    if (!existing || existing.userId !== userId) {
        throw new Error('No se encontró el libro en la colección del usuario');
    }
    const updated = await prisma_1.default.userBook.update({
        where: { id: userBookId },
        data,
        include: { book: true },
    });
    // Registrar actividad si el estado o la valoración cambiaron
    if (data.status && data.status !== existing.status) {
        if (data.status === 'READING') {
            await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_STARTED', bookId: existing.bookId } });
        }
        else if (data.status === 'COMPLETED') {
            await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_COMPLETED', bookId: existing.bookId } });
        }
    }
    if (data.rating !== undefined && data.rating !== existing.rating && data.rating > 0) {
        await prisma_1.default.activity.create({ data: { userId, type: 'BOOK_RATED', bookId: existing.bookId, rating: data.rating } });
    }
    return updated;
};
exports.updateUserBookStatus = updateUserBookStatus;
const removeBookFromCollection = async (userId, userBookId) => {
    const existing = await prisma_1.default.userBook.findUnique({
        where: { id: userBookId },
    });
    if (!existing || existing.userId !== userId) {
        throw new Error('No se encontró el libro en la colección del usuario');
    }
    return await prisma_1.default.userBook.delete({
        where: { id: userBookId },
    });
};
exports.removeBookFromCollection = removeBookFromCollection;
