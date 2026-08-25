import { z } from 'zod';

export const AddBookSchema = z.object({
  title: z.string().min(1, 'El título es obligatorio'),
  author: z.string().min(1, 'El autor es obligatorio'),
  coverUrl: z.string().url('Debe ser una URL válida').optional().or(z.literal('')),
  description: z.string().optional(),
  pages: z.number().optional(),
  status: z.enum(['WANT_TO_READ', 'READING', 'COMPLETED']).default('WANT_TO_READ'),
  progress: z.number().min(0).optional(),
  rating: z.number().min(1).max(5).optional(),
});

export const UpdateBookSchema = z.object({
  status: z.enum(['WANT_TO_READ', 'READING', 'COMPLETED']).optional(),
  progress: z.number().min(0).optional(),
  rating: z.number().min(1).max(5).optional(),
});
