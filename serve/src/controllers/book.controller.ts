import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AddBookSchema, UpdateBookSchema } from '../validators/book.validator';
import * as bookService from '../services/book.service';

export const getMyBooks = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const books = await bookService.getUserBooks(userId);
    
    res.status(200).json({
      success: true,
      data: books
    });
  } catch (error) {
    next(error);
  }
};

export const addBook = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const data = AddBookSchema.parse(req.body);
    
    const userBook = await bookService.addBookToCollection(
      userId,
      {
        title: data.title,
        author: data.author,
        coverUrl: data.coverUrl,
        description: data.description,
        pages: data.pages
      },
      data.status,
      data.progress,
      data.rating
    );
    
    res.status(201).json({
      success: true,
      message: 'Libro agregado a tu colección',
      data: userBook
    });
  } catch (error) {
    next(error);
  }
};

export const updateBookStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const userBookId = parseInt(req.params.id);
    const data = UpdateBookSchema.parse(req.body);
    
    const updated = await bookService.updateUserBookStatus(userId, userBookId, data);
    
    res.status(200).json({
      success: true,
      message: 'Estado del libro actualizado',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

export const removeBook = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const userBookId = parseInt(req.params.id);
    
    await bookService.removeBookFromCollection(userId, userBookId);
    
    res.status(200).json({
      success: true,
      message: 'Libro removido de tu colección'
    });
  } catch (error) {
    next(error);
  }
};
