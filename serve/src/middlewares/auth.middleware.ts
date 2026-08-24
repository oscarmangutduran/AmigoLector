import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-do-not-use-in-prod';

export interface AuthRequest extends Request {
  userId?: number;
}

export const authenticateJWT = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Bearer <token>

    jwt.verify(token, JWT_SECRET, (err, user: any) => {
      if (err) {
        res.status(403).json({ success: false, error: 'Token inválido o expirado' });
        return;
      }

      req.userId = user.userId;
      next();
    });
  } else {
    res.status(401).json({ success: false, error: 'Se requiere token de autenticación' });
  }
};
