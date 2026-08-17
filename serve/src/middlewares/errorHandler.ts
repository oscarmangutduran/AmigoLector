import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error(`[Error]: ${err.message}`);

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Error de validación',
      errors: err.errors
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: err.message || 'Error interno del servidor'
  });
};
