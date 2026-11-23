import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import prisma from '../models/prisma';

export interface AuthRequest extends Request {
  userId?: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || 'amigolector-dev-secret-change-in-production';
}

function signSegment(input: string): string {
  return crypto.createHmac('sha256', getJwtSecret()).update(input).digest('base64url');
}

export function createToken(userId: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  ).toString('base64url');

  const signature = signSegment(`${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
}

export function parseToken(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const expectedSig = signSegment(`${headerB64}.${payloadB64}`);
    const sigBuf = Buffer.from(signatureB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp < now) {
      return null;
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }

    return userId;
  } catch {
    return null;
  }
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'No autorizado' });
      return;
    }

    const token = authHeader.slice(7).trim();
    const userId = parseToken(token);
    if (!userId) {
      res.status(401).json({ success: false, error: 'Sesión inválida o expirada' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      res.status(401).json({ success: false, error: 'Sesión inválida o expirada' });
      return;
    }

    req.userId = userId;
    next();
  } catch (err) {
    next(err);
  }
};
