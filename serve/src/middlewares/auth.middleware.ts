import { Request, Response, NextFunction } from 'express';
import { store } from '../models/store';

export interface AuthRequest extends Request {
  userId?: number;
}

export function createToken(userId: number): string {
  return Buffer.from(`amigolector:${userId}:${Date.now()}`).toString('base64');
}

export function parseToken(token: string): number | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const parts = decoded.split(':');
    if (parts[0] === 'amigolector' && parts[1]) {
      const id = Number(parts[1]);
      if (!Number.isNaN(id)) return id;
    }
  } catch {
    // ignore
  }
  return null;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: 'No autorizado' });
    return;
  }

  const token = authHeader.slice(7);
  const userId = parseToken(token);
  if (!userId || !store.db.users.some((u) => u.id === userId)) {
    res.status(401).json({ success: false, error: 'Sesión inválida o expirada' });
    return;
  }

  req.userId = userId;
  next();
};
