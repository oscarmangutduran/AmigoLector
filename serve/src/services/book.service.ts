import prisma from '../models/prisma';
import { ReadingStatus } from '@prisma/client';

export const getUserBooks = async (userId: number) => {
  return await prisma.userBook.findMany({
    where: { userId },
    include: {
      book: true,
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });
};

export const addBookToCollection = async (
  userId: number,
  bookData: { title: string; author: string; coverUrl?: string; description?: string; pages?: number },
  status: ReadingStatus,
  progress?: number,
  rating?: number
) => {
  // 1. Verificar si el libro ya existe en nuestra base de datos (por título y autor, en un escenario real se usaría ISBN u otro ID)
  let book = await prisma.book.findFirst({
    where: {
      title: bookData.title,
      author: bookData.author,
    },
  });

  // 2. Si no existe, crearlo
  if (!book) {
    book = await prisma.book.create({
      data: {
        title: bookData.title,
        author: bookData.author,
        coverUrl: bookData.coverUrl,
        description: bookData.description,
        pages: bookData.pages || 0,
      },
    });
  } else if (!book.pages && bookData.pages) {
    // Si el libro ya existía pero no tenía páginas registradas, las actualizamos
    book = await prisma.book.update({
      where: { id: book.id },
      data: { pages: bookData.pages }
    });
  }

  // 3. Crear o actualizar la relación UserBook
  const userBook = await prisma.userBook.upsert({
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
    await prisma.activity.create({ data: { userId, type: 'BOOK_STARTED', bookId: book.id } });
  } else if (status === 'COMPLETED') {
    await prisma.activity.create({ data: { userId, type: 'BOOK_COMPLETED', bookId: book.id } });
  }
  
  if (rating && rating > 0) {
    await prisma.activity.create({ data: { userId, type: 'BOOK_RATED', bookId: book.id, rating } });
  }

  return userBook;
};

export const updateUserBookStatus = async (
  userId: number,
  userBookId: number,
  data: { status?: ReadingStatus; progress?: number; rating?: number }
) => {
  // Verificar que el registro pertenece al usuario
  const existing = await prisma.userBook.findUnique({
    where: { id: userBookId },
  });

  if (!existing || existing.userId !== userId) {
    throw new Error('No se encontró el libro en la colección del usuario');
  }

  const updated = await prisma.userBook.update({
    where: { id: userBookId },
    data,
    include: { book: true },
  });

  // Registrar actividad si el estado o la valoración cambiaron
  if (data.status && data.status !== existing.status) {
    if (data.status === 'READING') {
      await prisma.activity.create({ data: { userId, type: 'BOOK_STARTED', bookId: existing.bookId } });
    } else if (data.status === 'COMPLETED') {
      await prisma.activity.create({ data: { userId, type: 'BOOK_COMPLETED', bookId: existing.bookId } });
    }
  }

  if (data.rating !== undefined && data.rating !== existing.rating && data.rating > 0) {
    await prisma.activity.create({ data: { userId, type: 'BOOK_RATED', bookId: existing.bookId, rating: data.rating } });
  }

  return updated;
};

export const removeBookFromCollection = async (userId: number, userBookId: number) => {
  const existing = await prisma.userBook.findUnique({
    where: { id: userBookId },
  });

  if (!existing || existing.userId !== userId) {
    throw new Error('No se encontró el libro en la colección del usuario');
  }

  return await prisma.userBook.delete({
    where: { id: userBookId },
  });
};
