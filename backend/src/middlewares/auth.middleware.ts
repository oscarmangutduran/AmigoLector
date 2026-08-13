import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET: string = process.env.JWT_SECRET || 'super_secret_key_123';

export interface AuthRequest extends Request {
  user?: {
    id: number;
  };
}

export const authenticateJWT = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({ message: 'Unauthorized: No token provided' });
      return;
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET as string) as any;
      req.user = decoded;
      next();
    } catch (error) {
      res.status(403).json({ message: 'Forbidden: Invalid or expired token' });
    }
  } else {
    res.status(401).json({ message: 'Unauthorized: No token provided' });
  }
};
