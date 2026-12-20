import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import prisma from '../models/prisma';
import { INITIAL_SEED_USERS } from '../models/seedUsers';
import { ActivityType } from '../types/models';
import { AuthRequest, createToken } from '../middlewares/auth.middleware';
import {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
  sendAccountDeletedEmail,
} from '../services/email.service';
import {
  GoogleUserProfile,
  OAuthMode,
  buildGoogleAuthUrl,
  createSignedOAuthState,
  exchangeGoogleCodeForProfile,
  fetchGoogleProfileFromAccessToken,
  getGoogleClientId,
  getGoogleRedirectUri,
  isGoogleClientIdConfigured,
  isGoogleOAuthConfigured,
  sanitizeClientOrigin,
  sanitizeMobileRedirect,
  verifyGoogleIdToken,
  verifySignedOAuthState,
} from '../services/googleAuth.service';

let usersSeeded = false;
let seedingPromise: Promise<void> | null = null;

async function ensureUsersSeeded(): Promise<void> {
  if (usersSeeded) return;
  if (!seedingPromise) {
    seedingPromise = (async () => {
      const count = await prisma.user.count();
      if (count === 0) {
        for (const u of INITIAL_SEED_USERS) {
          const hashed = await bcrypt.hash(u.passwordPlain || '123456', 10);
          await prisma.user.upsert({
            where: { email: u.email.trim().toLowerCase() },
            update: {},
            create: {
              email: u.email.trim().toLowerCase(),
              username: u.username.trim().toLowerCase(),
              passwordHash: hashed,
              name: u.name,
              lastName: u.lastName || null,
              location: u.location || null,
              bio: u.bio || null,
              profilePhoto: u.profilePhoto || null,
              readingChallengeGoal: u.readingChallengeGoal || 12,
              favoriteGenres: JSON.stringify(u.favoriteGenres || []),
            },
          });
        }
      }
      usersSeeded = true;
    })().finally(() => {
      seedingPromise = null;
    });
  }
  await seedingPromise;
}

function serializeDbUser(u: {
  id: number;
  email: string;
  username: string;
  name: string;
  lastName: string | null;
  location: string | null;
  bio: string | null;
  profilePhoto: string | null;
  readingChallengeGoal: number;
  favoriteGenres: string;
}) {
  let genres: string[] = [];
  try {
    const parsed = JSON.parse(u.favoriteGenres);
    if (Array.isArray(parsed)) genres = parsed;
  } catch {
    genres = [];
  }
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    name: u.name,
    lastName: u.lastName || undefined,
    location: u.location || undefined,
    bio: u.bio || undefined,
    profilePhoto: u.profilePhoto || undefined,
    readingChallengeGoal: u.readingChallengeGoal,
    favoriteGenres: genres,
  };
}

function serializeBook(b: {
  id: number;
  title: string;
  author: string;
  genre: string;
  coverUrl: string;
  pages: number;
  description: string | null;
}) {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    genre: b.genre,
    coverUrl: b.coverUrl,
    pages: b.pages,
    description: b.description || undefined,
  };
}

function serializeRoom(room: {
  id: number;
  name: string;
  description: string;
  isPrivate: boolean;
  chapterProgress: string;
  creatorId: number;
  memberIds: number[];
  pendingMemberIds?: number[];
  book: {
    id: number;
    title: string;
    author: string;
    genre: string;
    coverUrl: string;
    pages: number;
    description: string | null;
  };
  messages: Array<{
    id: number;
    roomId: number;
    userId: number;
    userName: string;
    userAvatar: string;
    content: string;
    createdAt: Date;
  }>;
}) {
  return {
    id: room.id,
    name: room.name,
    description: room.description,
    isPrivate: room.isPrivate,
    chapterProgress: room.chapterProgress,
    book: serializeBook(room.book),
    creatorId: room.creatorId,
    memberIds: room.memberIds,
    pendingMemberIds: room.pendingMemberIds || [],
    messages: room.messages.map((m) => ({
      id: m.id,
      roomId: m.roomId,
      userId: m.userId,
      userName: m.userName,
      userAvatar: m.userAvatar,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

function buildRoomSummary(room: {
  id: number;
  name: string;
  chapterProgress: string;
  isPrivate: boolean;
  memberIds: number[];
  book: {
    id: number;
    title: string;
    author: string;
    genre: string;
    coverUrl: string;
    pages: number;
    description: string | null;
  };
}) {
  return {
    id: room.id,
    name: room.name,
    chapterProgress: room.chapterProgress,
    isPrivate: room.isPrivate,
    memberCount: room.memberIds.length,
    book: serializeBook(room.book),
  };
}

const LoginSchema = z.object({
  email: z.string().trim().email('Introduce un correo electrónico válido'),
  password: z.string().min(1, 'Introduce tu contraseña'),
});

const RegisterSchema = z.object({
  name: z.string().trim().min(1),
  username: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(4),
});

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(1).optional(),
  lastName: z.string().trim().nullable().optional(),
  location: z.string().trim().optional(),
  bio: z.string().optional(),
  readingChallengeGoal: z.number().int().min(0).optional(),
  favoriteGenres: z.array(z.string()).optional(),
  profilePhoto: z.string().optional(),
});

const CreatePostSchema = z.object({
  content: z.string().optional().default(''),
  imageUrl: z.string().nullable().optional(),
  bookId: z.number().optional(),
  rating: z.number().min(1).max(5).optional(),
});

const UpdatePostSchema = z.object({
  content: z.string().optional(),
  imageUrl: z.string().nullable().optional(),
});

const AddBookSchema = z.object({
  title: z.string().trim().min(1),
  author: z.string().trim().min(1),
  genre: z.string().trim().optional().default('Ficción Literaria'),
  pages: z.number().int().min(1).optional().default(250),
  coverUrl: z.string().optional(),
  status: z.enum(['WANT_TO_READ', 'READING', 'COMPLETED', 'ABANDONED']).optional().default('READING'),
  progress: z.number().int().min(0).max(100).optional(),
});

const UpdateUserBookSchema = z.object({
  status: z.enum(['WANT_TO_READ', 'READING', 'COMPLETED', 'ABANDONED']).optional(),
  progress: z.number().min(0).max(100).optional(),
  rating: z.number().min(0).max(5).optional(),
});

const CreateRoomSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().optional().default(''),
  bookTitle: z.string().trim().min(1),
  bookAuthor: z.string().trim().optional().default('Autor'),
  isPrivate: z.boolean().optional().default(false),
});

const UpdateRoomSchema = z.object({
  name: z.string().trim().min(1, 'El nombre de la sala es obligatorio').optional(),
  description: z.string().trim().optional(),
  bookTitle: z.string().trim().min(1, 'El título del libro es obligatorio').optional(),
  bookAuthor: z.string().trim().min(1).optional(),
  chapterProgress: z.string().trim().min(1).optional(),
  isPrivate: z.boolean().optional(),
});

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureUsersSeeded();
    const { email, password } = LoginSchema.parse(req.body);
    const cleanEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Este correo no está registrado o las credenciales son incorrectas',
      });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({
        success: false,
        error: 'Este correo no está registrado o las credenciales son incorrectas',
      });
      return;
    }
    const token = createToken(user.id);
    res.json({ success: true, data: { token, user: serializeDbUser(user) } });
  } catch (err) {
    next(err);
  }
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureUsersSeeded();
    const { name, username, email, password } = RegisterSchema.parse(req.body);
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.replace(/^@/, '').trim().toLowerCase();

    const exists = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { username: cleanUsername }],
      },
    });
    if (exists) {
      res.status(400).json({ success: false, error: 'El correo o nombre de usuario ya está registrado' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
      data: {
        email: cleanEmail,
        username: cleanUsername,
        passwordHash,
        name: name.trim(),
        location: 'España',
        bio: 'Nuevo lector en AmigoLector.',
        profilePhoto: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=C85A32&color=FFFFFF`,
        readingChallengeGoal: 12,
        favoriteGenres: JSON.stringify(['Novela', 'Ficción']),
      },
    });

    const emailSent = await sendWelcomeEmail(cleanEmail, name.trim(), cleanUsername).catch(() => false);

    const token = createToken(newUser.id);
    res.status(201).json({
      success: true,
      data: { token, user: serializeDbUser(newUser), emailSent },
    });
  } catch (err) {
    next(err);
  }
};

const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

const ResetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().min(4),
  newPassword: z.string().min(4),
});

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureUsersSeeded();
    const { email } = ForgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) {
      res.status(404).json({ success: false, error: 'No existe ninguna cuenta con ese correo electrónico' });
      return;
    }

    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetCode,
        resetExpires: BigInt(Date.now() + 15 * 60 * 1000),
      },
    });

    const emailSent = await sendPasswordResetEmail(user.email, user.name, resetCode);

    res.json({
      success: true,
      data: {
        emailSent,
        message: emailSent
          ? `Hemos enviado un código de recuperación a ${user.email}`
          : `Código generado para ${user.email}`,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureUsersSeeded();
    const { email, code, newPassword } = ResetPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user || !user.resetCode || user.resetCode !== code.trim()) {
      res.status(400).json({ success: false, error: 'Código de recuperación inválido' });
      return;
    }
    if (user.resetExpires && Date.now() > Number(user.resetExpires)) {
      res.status(400).json({ success: false, error: 'El código ha expirado. Solicita uno nuevo.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetCode: null,
        resetExpires: null,
      },
    });

    const emailSent = await sendPasswordChangedEmail(user.email, user.name).catch(() => false);

    res.json({
      success: true,
      data: {
        message: 'Contraseña actualizada correctamente',
        emailSent,
      },
    });
  } catch (err) {
    next(err);
  }
};

const GoogleTokenSchema = z
  .object({
    idToken: z.string().trim().min(1).optional(),
    accessToken: z.string().trim().min(1).optional(),
  })
  .refine((data) => Boolean(data.idToken || data.accessToken), {
    message: 'Se requiere idToken o accessToken de Google',
  });

async function generateUniqueUsername(base: string): Promise<string> {
  const sanitized = base.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'lector';
  let candidate = sanitized;
  for (let i = 0; i < 8; i++) {
    const existing = await prisma.user.findUnique({ where: { username: candidate } });
    if (!existing) return candidate;
    candidate = `${sanitized}${Math.floor(100 + Math.random() * 900)}`;
  }
  return `${sanitized}_${Date.now().toString().slice(-4)}`;
}

async function findOrCreateGoogleUser(profile: GoogleUserProfile) {
  await ensureUsersSeeded();
  const cleanEmail = profile.email.trim().toLowerCase();
  let user = await prisma.user.findUnique({ where: { email: cleanEmail } });

  if (!user) {
    const username = await generateUniqueUsername(cleanEmail.split('@')[0]);
    const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const displayName = profile.givenName || profile.name || username;
    user = await prisma.user.create({
      data: {
        email: cleanEmail,
        username,
        passwordHash: randomPasswordHash,
        name: displayName,
        lastName: profile.familyName || null,
        location: 'España',
        bio: 'Nuevo lector en AmigoLector.',
        profilePhoto:
          profile.picture ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=C85A32&color=FFFFFF`,
        readingChallengeGoal: 12,
        favoriteGenres: JSON.stringify(['Novela', 'Ficción']),
      },
    });
    await sendWelcomeEmail(cleanEmail, displayName, username).catch(() => false);
  } else if (profile.picture && user.profilePhoto?.includes('ui-avatars.com')) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { profilePhoto: profile.picture },
    });
  }

  const token = createToken(user.id);
  return { token, user: serializeDbUser(user) };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFragmentRedirectUrl(baseUrl: string, params: Record<string, string>): string {
  const hash = new URLSearchParams(params).toString();
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}#${hash}`;
}

function renderGooglePopupHtml(
  payload: Record<string, unknown>,
  targetOrigin: string,
  messageText: string,
  fallbackRedirectUrl?: string
): string {
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOrigin = JSON.stringify(targetOrigin);
  const safeFallback = JSON.stringify(fallbackRedirectUrl || '');
  const safeMsg = escapeHtml(messageText);
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" /><title>AmigoLector - Google</title></head>
<body style="font-family: system-ui, sans-serif; background:#FDFBF7; color:#1E293B; display:flex; align-items:center; justify-content:center; height:100vh; margin:0;">
  <div style="text-align:center; padding:24px; max-width:360px;">
    <h2 style="margin:0 0 8px;">AmigoLector</h2>
    <p style="margin:0 0 16px; color:#64748B;">${safeMsg}</p>
    <button onclick="window.close()" style="background:#C85A32; color:#fff; border:none; padding:10px 18px; border-radius:999px; cursor:pointer; font-weight:600;">Cerrar ventana</button>
  </div>
  <script>
    (function() {
      var data = ${safeJson};
      var targetOrigin = ${safeOrigin};
      var fallbackUrl = ${safeFallback};
      try {
        if (window.opener) {
          window.opener.postMessage(data, targetOrigin);
          setTimeout(function() { window.close(); }, 150);
          return;
        }
      } catch (e) {}
      if (fallbackUrl) {
        window.location.replace(fallbackUrl);
      }
    })();
  </script>
</body>
</html>`;
}

function sendGoogleAuthResult(
  res: Response,
  opts: {
    mode: OAuthMode;
    origin: string;
    mobileRedirect?: string;
    status: number;
    token?: string;
    user?: ReturnType<typeof serializeDbUser>;
    error?: string;
  }
): void {
  const webLoginUrl = `${opts.origin}/login`;
  if (opts.token) {
    const fragmentParams = { google_token: opts.token };
    if (opts.mode === 'mobile') {
      res.redirect(buildFragmentRedirectUrl(sanitizeMobileRedirect(opts.mobileRedirect), fragmentParams));
      return;
    }
    const fallbackUrl = buildFragmentRedirectUrl(webLoginUrl, fragmentParams);
    if (opts.mode === 'redirect') {
      res.redirect(fallbackUrl);
      return;
    }
    res
      .status(opts.status)
      .type('html')
      .send(
        renderGooglePopupHtml(
          { type: 'AMIGOLECTOR_GOOGLE_AUTH_SUCCESS', token: opts.token, user: opts.user },
          opts.origin,
          'Sesión iniciada con Google. Redirigiendo...',
          fallbackUrl
        )
      );
    return;
  }

  const errorMsg = opts.error || 'No se pudo iniciar sesión con Google.';
  const fragmentParams = { google_error: errorMsg };
  if (opts.mode === 'mobile') {
    res.redirect(buildFragmentRedirectUrl(sanitizeMobileRedirect(opts.mobileRedirect), fragmentParams));
    return;
  }
  const fallbackUrl = buildFragmentRedirectUrl(webLoginUrl, fragmentParams);
  if (opts.mode === 'redirect') {
    res.redirect(fallbackUrl);
    return;
  }
  res
    .status(opts.status)
    .type('html')
    .send(
      renderGooglePopupHtml(
        { type: 'AMIGOLECTOR_GOOGLE_AUTH_ERROR', error: errorMsg },
        opts.origin,
        errorMsg,
        fallbackUrl
      )
    );
}

export const googleAuthStatus = (_req: Request, res: Response): void => {
  const clientId = getGoogleClientId();
  res.json({
    success: true,
    data: {
      configured: isGoogleClientIdConfigured(),
      codeFlowConfigured: isGoogleOAuthConfigured(),
      clientId: clientId || null,
      redirectUri: getGoogleRedirectUri(),
    },
  });
};

export const googleAuthStart = async (req: Request, res: Response): Promise<void> => {
  const rawMode = typeof req.query.mode === 'string' ? req.query.mode : 'popup';
  const mode: OAuthMode = rawMode === 'redirect' || rawMode === 'mobile' ? rawMode : 'popup';
  const origin = sanitizeClientOrigin(typeof req.query.origin === 'string' ? req.query.origin : undefined);
  const mobileRedirect =
    mode === 'mobile'
      ? sanitizeMobileRedirect(typeof req.query.redirect === 'string' ? req.query.redirect : undefined)
      : undefined;

  if (!isGoogleOAuthConfigured()) {
    sendGoogleAuthResult(res, {
      mode,
      origin,
      mobileRedirect,
      status: 503,
      error:
        'Google OAuth no está configurado en el servidor. Añade GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en las variables de entorno.',
    });
    return;
  }

  const state = createSignedOAuthState({ origin, mode, mobileRedirect });
  res.redirect(buildGoogleAuthUrl(state));
};

export const googleAuthCallback = async (req: Request, res: Response): Promise<void> => {
  const stateRaw = typeof req.query.state === 'string' ? req.query.state : undefined;
  const verifiedState = verifySignedOAuthState(stateRaw);
  const origin = verifiedState?.origin || sanitizeClientOrigin();
  const mode: OAuthMode = verifiedState?.mode || 'popup';
  const mobileRedirect = verifiedState?.mobileRedirect;

  if (!verifiedState) {
    sendGoogleAuthResult(res, {
      mode,
      origin,
      mobileRedirect,
      status: 400,
      error: 'La sesión de autenticación con Google expiró o no es válida. Inténtalo de nuevo.',
    });
    return;
  }

  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';

  if (oauthError || !code) {
    const msg =
      oauthError === 'access_denied'
        ? 'Inicio de sesión con Google cancelado por el usuario.'
        : 'No se recibió autorización de Google.';
    sendGoogleAuthResult(res, { mode, origin, mobileRedirect, status: 400, error: msg });
    return;
  }

  try {
    const googleProfile = await exchangeGoogleCodeForProfile(code);
    const { token, user } = await findOrCreateGoogleUser(googleProfile);
    sendGoogleAuthResult(res, { mode, origin, mobileRedirect, status: 200, token, user });
  } catch (err: any) {
    const msg = err?.message || 'Error al autenticar con Google';
    sendGoogleAuthResult(res, { mode, origin, mobileRedirect, status: 400, error: msg });
  }
};

export const googleAuthToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { idToken, accessToken } = GoogleTokenSchema.parse(req.body);
    const googleProfile = idToken
      ? await verifyGoogleIdToken(idToken)
      : await fetchGoogleProfileFromAccessToken(accessToken!, true);
    const { token, user } = await findOrCreateGoogleUser(googleProfile);
    res.json({ success: true, data: { token, user } });
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const [user, rawUserBooks, imageActivities] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.userBook.findMany({
        where: { userId },
        include: { book: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.activityPost.findMany({
        where: { userId, imageUrl: { not: null } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }

    const userBooks = rawUserBooks.map((ub) => ({
      id: ub.id,
      userId: ub.userId,
      bookId: ub.bookId,
      status: ub.status,
      progress: ub.progress,
      rating: ub.rating,
      book: serializeBook(ub.book),
    }));

    const completedBooks = userBooks.filter((ub) => ub.status === 'COMPLETED');
    const booksRead = completedBooks.length;
    const pagesRead = completedBooks.reduce((sum, ub) => sum + (ub.book.pages || 0), 0);

    const uploadedImages = imageActivities
      .filter((a) => Boolean(a.imageUrl))
      .map((a) => ({
        id: a.id,
        imageUrl: a.imageUrl!,
        content: a.content,
        createdAt: a.createdAt.toISOString(),
      }));

    res.json({
      success: true,
      data: {
        ...serializeDbUser(user),
        booksRead,
        pagesRead,
        userBooks,
        uploadedImages,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const payload = UpdateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(payload.name !== undefined && {
          name: payload.name,
          ...(payload.lastName === undefined && { lastName: null }),
        }),
        ...(payload.lastName !== undefined && { lastName: payload.lastName || null }),
        ...(payload.location !== undefined && { location: payload.location }),
        ...(payload.bio !== undefined && { bio: payload.bio }),
        ...(payload.readingChallengeGoal !== undefined && {
          readingChallengeGoal: payload.readingChallengeGoal,
        }),
        ...(payload.favoriteGenres !== undefined && {
          favoriteGenres: JSON.stringify(payload.favoriteGenres),
        }),
        ...(payload.profilePhoto !== undefined &&
          payload.profilePhoto.trim() && { profilePhoto: payload.profilePhoto }),
      },
    });
    res.json({ success: true, data: serializeDbUser(updated) });
  } catch (err) {
    next(err);
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }

    // Retirar al usuario de memberIds y pendingMemberIds en salas creadas por otros usuarios
    const roomsWithMember = await prisma.readingRoom.findMany({
      where: {
        OR: [{ memberIds: { has: userId } }, { pendingMemberIds: { has: userId } }],
        creatorId: { not: userId },
      },
      select: { id: true, memberIds: true, pendingMemberIds: true },
    });

    await Promise.all(
      roomsWithMember.map((room) =>
        prisma.readingRoom.update({
          where: { id: room.id },
          data: {
            memberIds: room.memberIds.filter((id) => id !== userId),
            pendingMemberIds: room.pendingMemberIds.filter((id) => id !== userId),
          },
        })
      )
    );

    // Eliminar la cuenta (Prisma elimina en cascada libros, amistades, chats, publicaciones y salas creadas)
    await prisma.user.delete({ where: { id: userId } });

    const emailSent = await sendAccountDeletedEmail(user.email, user.name).catch(() => false);

    res.json({
      success: true,
      data: {
        deletedUserId: userId,
        emailSent,
        message: 'Tu cuenta ha sido dada de baja correctamente',
      },
    });
  } catch (err) {
    next(err);
  }
};

async function recordActivity(input: {
  userId: number;
  type: ActivityType;
  content: string;
  imageUrl?: string | null;
  bookId?: number | null;
  roomId?: number | null;
  progress?: number | null;
  rating?: number | null;
}) {
  return prisma.activityPost.create({
    data: {
      userId: input.userId,
      type: input.type,
      content: input.content,
      imageUrl: input.imageUrl ?? null,
      bookId: input.bookId ?? null,
      roomId: input.roomId ?? null,
      progress: input.progress ?? null,
      rating: input.rating ?? null,
      likes: 0,
    },
  });
}

export const getFeed = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const accepted = await prisma.friendRequest.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
    });
    const friendIds = Array.from(
      new Set(accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId)))
    );
    const feedUserIds = Array.from(new Set([userId, ...friendIds]));

    const [feedUsers, rawActivities, friendBooks, allRooms] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: feedUserIds } } }),
      prisma.activityPost.findMany({
        where: { userId: { in: feedUserIds } },
        include: {
          book: true,
          room: { include: { book: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      friendIds.length > 0
        ? prisma.userBook.findMany({
            where: {
              userId: { in: friendIds },
              status: { not: 'ABANDONED' },
            },
            include: { book: true },
            orderBy: { updatedAt: 'desc' },
          })
        : Promise.resolve([]),
      friendIds.length > 0
        ? prisma.readingRoom.findMany({
            include: { book: true },
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    const userMap = new Map<
      number,
      { id: number; name: string; username: string; profilePhoto?: string }
    >();
    for (const u of feedUsers) {
      userMap.set(u.id, {
        id: u.id,
        name: `${u.name} ${u.lastName || ''}`.trim(),
        username: u.username,
        profilePhoto: u.profilePhoto || undefined,
      });
    }

    const seenBookKeys = new Set<string>();
    const seenRoomKeys = new Set<string>();

    const items: Array<{
      id: number;
      userId: number;
      type: string;
      content: string;
      imageUrl: string | null;
      book?: ReturnType<typeof serializeBook>;
      room?: ReturnType<typeof buildRoomSummary>;
      progress?: number;
      rating?: number;
      likes: number;
      likedByMe: boolean;
      savedByMe: boolean;
      createdAt: string;
      user: { id: number; name: string; username: string; profilePhoto?: string };
    }> = [];

    const resolveUser = (uid: number) =>
      userMap.get(uid) || {
        id: uid,
        name: 'Lector',
        username: `lector_${uid}`,
        profilePhoto: undefined,
      };

    for (const act of rawActivities) {
      if (act.type === 'ROOM_JOINED') {
        if (!act.room) continue;
        seenRoomKeys.add(`${act.userId}:${act.room.id}`);
      }
      if (act.book) {
        seenBookKeys.add(`${act.userId}:${act.book.id}`);
      }
      const likedIds = Array.isArray(act.likedByIds) ? act.likedByIds : [];
      const savedIds = Array.isArray(act.savedByIds) ? act.savedByIds : [];
      items.push({
        id: act.id,
        userId: act.userId,
        type: act.type,
        content: act.content,
        imageUrl: act.imageUrl,
        ...(act.book && { book: serializeBook(act.book) }),
        ...(act.room && { room: buildRoomSummary(act.room) }),
        ...(act.progress !== null && { progress: act.progress }),
        ...(act.rating !== null && { rating: act.rating }),
        likes: likedIds.length || act.likes,
        likedByMe: likedIds.includes(userId),
        savedByMe: savedIds.includes(userId),
        createdAt: act.createdAt.toISOString(),
        user: resolveUser(act.userId),
      });
    }

    // Actividad derivada de libros existentes de amigos si no tienen entrada en ActivityPost
    for (const ub of friendBooks) {
      const key = `${ub.userId}:${ub.book.id}`;
      if (seenBookKeys.has(key)) continue;
      seenBookKeys.add(key);

      const type: ActivityType =
        ub.status === 'COMPLETED'
          ? 'BOOK_COMPLETED'
          : ub.status === 'READING'
            ? 'BOOK_READING'
            : 'BOOK_FAVORITE';
      const content =
        ub.status === 'COMPLETED'
          ? `Ha terminado de leer "${ub.book.title}" de ${ub.book.author}.`
          : ub.status === 'READING'
            ? `Está leyendo "${ub.book.title}" de ${ub.book.author}.`
            : `Quiere leer "${ub.book.title}" de ${ub.book.author}.`;

      items.push({
        id: 1000000 + ub.id,
        userId: ub.userId,
        type,
        content,
        imageUrl: null,
        book: serializeBook(ub.book),
        progress: ub.progress,
        rating: ub.rating || (ub.status === 'COMPLETED' ? 5 : undefined),
        likes: 0,
        likedByMe: false,
        savedByMe: false,
        createdAt: ub.updatedAt.toISOString(),
        user: resolveUser(ub.userId),
      });
    }

    // Actividad derivada de salas existentes donde participan amigos
    for (const room of allRooms) {
      const friendParticipants = Array.from(
        new Set([room.creatorId, ...room.memberIds])
      ).filter((uid) => friendIds.includes(uid));

      for (const fid of friendParticipants) {
        const key = `${fid}:${room.id}`;
        if (seenRoomKeys.has(key)) continue;
        seenRoomKeys.add(key);

        const isCreator = room.creatorId === fid;
        items.push({
          id: 2000000 + room.id * 1000 + fid,
          userId: fid,
          type: 'ROOM_JOINED',
          content: isCreator
            ? `Creó la sala de lectura "${room.name}" sobre "${room.book.title}".`
            : `Participa en la sala de lectura "${room.name}".`,
          imageUrl: null,
          room: buildRoomSummary(room),
          likes: 0,
          likedByMe: false,
          savedByMe: false,
          createdAt: room.createdAt.toISOString(),
          user: resolveUser(fid),
        });
      }
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

export const createPost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const { content, imageUrl, bookId, rating } = CreatePostSchema.parse(req.body);
    if (!content.trim() && !imageUrl) {
      res.status(400).json({ success: false, error: 'Incluye un texto o una imagen para publicar.' });
      return;
    }

    const book = bookId ? await prisma.book.findUnique({ where: { id: bookId } }) : null;
    const newPost = await prisma.activityPost.create({
      data: {
        userId,
        type: book ? 'BOOK_RECOMMENDATION' : 'USER_POST',
        content: content.trim(),
        imageUrl: imageUrl || null,
        bookId: book?.id ?? null,
        rating: rating ?? null,
        likes: 0,
      },
      include: { book: true },
    });

    res.status(201).json({
      success: true,
      data: {
        id: newPost.id,
        userId: newPost.userId,
        type: newPost.type,
        content: newPost.content,
        imageUrl: newPost.imageUrl,
        ...(newPost.book && { book: serializeBook(newPost.book) }),
        ...(newPost.rating !== null && { rating: newPost.rating }),
        likes: newPost.likes,
        likedByMe: false,
        savedByMe: false,
        createdAt: newPost.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updatePost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ success: false, error: 'Publicación inválida' });
      return;
    }

    const payload = UpdatePostSchema.parse(req.body);
    const existing = await prisma.activityPost.findUnique({ where: { id: postId } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Publicación no encontrada' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el autor puede editar esta publicación' });
      return;
    }

    const nextContent = payload.content !== undefined ? payload.content.trim() : existing.content;
    const nextImageUrl = payload.imageUrl !== undefined ? payload.imageUrl : existing.imageUrl;

    if (!nextContent && !nextImageUrl) {
      res.status(400).json({
        success: false,
        error: 'La publicación debe contener texto o una imagen.',
      });
      return;
    }

    const updated = await prisma.activityPost.update({
      where: { id: postId },
      data: {
        content: nextContent,
        imageUrl: nextImageUrl,
      },
      include: { book: true },
    });

    res.json({
      success: true,
      data: {
        id: updated.id,
        userId: updated.userId,
        type: updated.type,
        content: updated.content,
        imageUrl: updated.imageUrl,
        ...(updated.book && { book: serializeBook(updated.book) }),
        ...(updated.rating !== null && { rating: updated.rating }),
        likes: updated.likedByIds.length || updated.likes,
        likedByMe: updated.likedByIds.includes(userId),
        savedByMe: updated.savedByIds.includes(userId),
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ success: false, error: 'Publicación inválida' });
      return;
    }

    const existing = await prisma.activityPost.findUnique({ where: { id: postId } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Publicación no encontrada' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el autor puede eliminar esta publicación' });
      return;
    }

    await prisma.activityPost.delete({ where: { id: postId } });
    res.json({ success: true, data: { deletedPostId: postId } });
  } catch (err) {
    next(err);
  }
};

export const togglePostLike = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ success: false, error: 'Publicación inválida' });
      return;
    }

    const post = await prisma.activityPost.findUnique({ where: { id: postId } });
    if (!post) {
      res.status(404).json({ success: false, error: 'Publicación no encontrada' });
      return;
    }

    const current = Array.isArray(post.likedByIds) ? post.likedByIds : [];
    const exists = current.includes(userId);
    const nextIds = exists ? current.filter((id) => id !== userId) : [...current, userId];

    const updated = await prisma.activityPost.update({
      where: { id: postId },
      data: {
        likedByIds: nextIds,
        likes: nextIds.length,
      },
    });

    res.json({
      success: true,
      data: {
        postId: updated.id,
        likedByMe: !exists,
        likes: updated.likes,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const togglePostSave = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ success: false, error: 'Publicación inválida' });
      return;
    }

    const post = await prisma.activityPost.findUnique({ where: { id: postId } });
    if (!post) {
      res.status(404).json({ success: false, error: 'Publicación no encontrada' });
      return;
    }

    const current = Array.isArray(post.savedByIds) ? post.savedByIds : [];
    const exists = current.includes(userId);
    const nextIds = exists ? current.filter((id) => id !== userId) : [...current, userId];

    const updated = await prisma.activityPost.update({
      where: { id: postId },
      data: {
        savedByIds: nextIds,
      },
    });

    res.json({
      success: true,
      data: {
        postId: updated.id,
        savedByMe: !exists,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getBooks = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const rows = await prisma.userBook.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      success: true,
      data: rows.map((ub) => ({
        id: ub.id,
        userId: ub.userId,
        bookId: ub.bookId,
        status: ub.status,
        progress: ub.progress,
        rating: ub.rating,
        book: serializeBook(ub.book),
      })),
    });
  } catch (err) {
    next(err);
  }
};

export const addBook = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const { title, author, genre, pages, coverUrl, status, progress } = AddBookSchema.parse(req.body);
    const resolvedProgress =
      typeof progress === 'number'
        ? progress
        : status === 'COMPLETED'
          ? 100
          : status === 'READING'
            ? 45
            : status === 'ABANDONED'
              ? 34
              : 0;

    const book = await prisma.book.create({
      data: {
        title,
        author,
        genre,
        pages,
        coverUrl: coverUrl || 'https://covers.openlibrary.org/b/id/8231990-M.jpg',
      },
    });

    const newUserBook = await prisma.userBook.create({
      data: {
        userId,
        bookId: book.id,
        status,
        progress: resolvedProgress,
        rating: status === 'COMPLETED' ? 5 : 0,
      },
      include: { book: true },
    });

    if (status !== 'ABANDONED') {
      await recordActivity({
        userId,
        type:
          status === 'COMPLETED'
            ? 'BOOK_COMPLETED'
            : status === 'READING'
              ? 'BOOK_READING'
              : 'BOOK_FAVORITE',
        content:
          status === 'COMPLETED'
            ? `Ha terminado de leer "${book.title}" de ${book.author}.`
            : status === 'READING'
              ? `Ha empezado a leer "${book.title}" de ${book.author}.`
              : `Añadió "${book.title}" a su lista de lectura.`,
        bookId: book.id,
        progress: newUserBook.progress,
        rating: newUserBook.rating || null,
      });
    }

    res.status(201).json({
      success: true,
      data: {
        id: newUserBook.id,
        userId: newUserBook.userId,
        bookId: newUserBook.bookId,
        status: newUserBook.status,
        progress: newUserBook.progress,
        rating: newUserBook.rating,
        book: serializeBook(newUserBook.book),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserBook = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const id = Number(req.params.id);
    const payload = UpdateUserBookSchema.parse(req.body);

    const existing = await prisma.userBook.findFirst({
      where: { id, userId },
      include: { book: true },
    });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Libro no encontrado' });
      return;
    }

    const nextStatus = payload.status ?? existing.status;
    const nextProgress =
      payload.progress !== undefined
        ? payload.progress
        : payload.status === 'COMPLETED'
          ? 100
          : existing.progress;
    const nextRating = payload.rating ?? existing.rating;

    const updated = await prisma.userBook.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        progress: nextProgress,
        rating: nextRating,
      },
      include: { book: true },
    });

    if (nextStatus === 'COMPLETED' && existing.status !== 'COMPLETED') {
      await recordActivity({
        userId,
        type: 'BOOK_COMPLETED',
        content: `Ha terminado de leer "${updated.book.title}" de ${updated.book.author}.`,
        bookId: updated.book.id,
        progress: 100,
        rating: nextRating || 5,
      });
    } else if (payload.rating === 5 && existing.rating !== 5) {
      await recordActivity({
        userId,
        type: 'BOOK_FAVORITE',
        content: `Marcó "${updated.book.title}" con 5 estrellas.`,
        bookId: updated.book.id,
        rating: 5,
      });
    } else if (
      nextStatus === 'READING' &&
      (existing.status !== 'READING' || nextProgress !== existing.progress)
    ) {
      const existingReading = await prisma.activityPost.findFirst({
        where: { userId, type: 'BOOK_READING', bookId: updated.book.id },
        orderBy: { createdAt: 'desc' },
      });
      if (existingReading) {
        await prisma.activityPost.update({
          where: { id: existingReading.id },
          data: {
            progress: nextProgress,
            content: `Lleva un ${nextProgress}% de "${updated.book.title}".`,
            createdAt: new Date(),
          },
        });
      } else {
        await recordActivity({
          userId,
          type: 'BOOK_READING',
          content: `Está leyendo "${updated.book.title}" (${nextProgress}%).`,
          bookId: updated.book.id,
          progress: nextProgress,
        });
      }
    }

    res.json({
      success: true,
      data: {
        id: updated.id,
        userId: updated.userId,
        bookId: updated.bookId,
        status: updated.status,
        progress: updated.progress,
        rating: updated.rating,
        book: serializeBook(updated.book),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteUserBook = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const id = Number(req.params.id);
    const existing = await prisma.userBook.findFirst({
      where: { id, userId },
      select: { id: true, bookId: true },
    });
    if (existing) {
      await Promise.all([
        prisma.userBook.delete({ where: { id: existing.id } }),
        prisma.activityPost.deleteMany({
          where: {
            userId,
            bookId: existing.bookId,
            type: { in: ['BOOK_READING', 'BOOK_COMPLETED', 'BOOK_FAVORITE'] },
          },
        }),
      ]);
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const getFriendsData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const [allRequests, allDbUsers] = await Promise.all([
      prisma.friendRequest.findMany({
        where: {
          OR: [{ fromUserId: userId }, { toUserId: userId }],
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({ orderBy: { id: 'asc' } }),
    ]);

    const accepted = allRequests.filter((fr) => fr.status === 'ACCEPTED');
    const friendIds = accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId));

    const friends = allDbUsers.filter((u) => friendIds.includes(u.id)).map(serializeDbUser);

    const pendingRequests = allRequests
      .filter((fr) => fr.toUserId === userId && fr.status === 'PENDING')
      .map((fr) => {
        const fromUser = allDbUsers.find((u) => u.id === fr.fromUserId) || allDbUsers[0];
        return {
          id: fr.id,
          fromUser: {
            id: fromUser.id,
            name: `${fromUser.name} ${fromUser.lastName || ''}`.trim(),
            username: fromUser.username,
            profilePhoto: fromUser.profilePhoto || undefined,
            bio: fromUser.bio || undefined,
          },
          createdAt: fr.createdAt.toISOString(),
        };
      });

    res.json({ success: true, data: { friends, pendingRequests, discover: [] } });
  } catch (err) {
    next(err);
  }
};

export const respondFriendRequest = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = Number(req.params.id);
    const { accept } = req.body as { accept: boolean };
    const fr = await prisma.friendRequest.findUnique({ where: { id } });
    if (!fr) {
      res.status(404).json({ success: false, error: 'Solicitud no encontrada' });
      return;
    }
    const updated = await prisma.friendRequest.update({
      where: { id },
      data: { status: accept ? 'ACCEPTED' : 'REJECTED' },
    });
    res.json({
      success: true,
      data: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

const SendFriendRequestSchema = z
  .object({
    toUserId: z.number().int().positive().optional(),
    username: z.string().trim().min(1).optional(),
    identifier: z.string().trim().min(1).optional(),
  })
  .refine((data) => Boolean(data.toUserId || data.username || data.identifier), {
    message: 'Introduce el @usuario o correo de la persona que quieres agregar',
  });

export const sendFriendRequest = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const parsed = SendFriendRequestSchema.parse(req.body);

    let target: { id: number; username: string; name: string } | null = null;
    if (parsed.toUserId) {
      target = await prisma.user.findUnique({
        where: { id: parsed.toUserId },
        select: { id: true, username: true, name: true },
      });
    } else {
      const raw = (parsed.identifier || parsed.username || '').trim().toLowerCase();
      const cleanUsername = raw.replace(/^@/, '');
      target = await prisma.user.findFirst({
        where: {
          OR: [{ username: cleanUsername }, { email: raw }],
        },
        select: { id: true, username: true, name: true },
      });
    }

    if (!target) {
      res.status(404).json({
        success: false,
        error: 'No se encontró ningún usuario registrado con ese @usuario o correo',
      });
      return;
    }

    if (target.id === userId) {
      res.status(400).json({
        success: false,
        error: 'No puedes enviarte una solicitud de amistad a ti mismo',
      });
      return;
    }

    const toUserId = target.id;
    const existing = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { fromUserId: userId, toUserId },
          { fromUserId: toUserId, toUserId: userId },
        ],
      },
    });

    if (existing) {
      if (existing.status === 'ACCEPTED') {
        res.status(400).json({
          success: false,
          error: `@${target.username} ya está en tu lista de amigos`,
        });
        return;
      }
      if (existing.status === 'PENDING' && existing.fromUserId === userId) {
        res.status(400).json({
          success: false,
          error: `Ya enviaste una solicitud de amistad a @${target.username}`,
        });
        return;
      }
      if (existing.status === 'PENDING' && existing.fromUserId === toUserId) {
        await prisma.friendRequest.update({
          where: { id: existing.id },
          data: { status: 'ACCEPTED' },
        });
        res.status(201).json({
          success: true,
          data: {
            status: 'ACCEPTED',
            message: `¡Ahora eres amigo de @${target.username}!`,
          },
        });
        return;
      }
      if (existing.status === 'REJECTED') {
        await prisma.friendRequest.delete({ where: { id: existing.id } });
        await prisma.friendRequest.create({
          data: { fromUserId: userId, toUserId, status: 'PENDING' },
        });
      }
    } else {
      await prisma.friendRequest.create({
        data: { fromUserId: userId, toUserId, status: 'PENDING' },
      });
    }

    res.status(201).json({
      success: true,
      data: {
        status: 'PENDING',
        message: `Solicitud de amistad enviada a @${target.username}`,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const removeFriend = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const friendId = Number(req.params.friendId);
    await prisma.friendRequest.deleteMany({
      where: {
        OR: [
          { fromUserId: userId, toUserId: friendId },
          { fromUserId: friendId, toUserId: userId },
        ],
      },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const getRooms = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rooms = await prisma.readingRoom.findMany({
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: rooms.map(serializeRoom) });
  } catch (err) {
    next(err);
  }
};

export const createRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const { name, description, bookTitle, bookAuthor, isPrivate } = CreateRoomSchema.parse(req.body);

    const book = await prisma.book.create({
      data: {
        title: bookTitle,
        author: bookAuthor,
        genre: 'Ficción Literaria',
        pages: 300,
        coverUrl: 'https://covers.openlibrary.org/b/id/8259443-M.jpg',
      },
    });

    const newRoom = await prisma.readingRoom.create({
      data: {
        name,
        description: description || 'Debate literario abierto para compartir impresiones.',
        isPrivate,
        chapterProgress: 'Lectura en curso • Capítulo 1',
        bookId: book.id,
        creatorId: userId,
        memberIds: [userId],
      },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    await recordActivity({
      userId,
      type: 'ROOM_JOINED',
      content: `Creó la sala de lectura "${newRoom.name}" sobre "${book.title}".`,
      roomId: newRoom.id,
    });

    res.status(201).json({ success: true, data: serializeRoom(newRoom) });
  } catch (err) {
    next(err);
  }
};

export const updateRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      res.status(400).json({ success: false, error: 'ID de sala inválido' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({
      where: { id: roomId },
      include: { book: true },
    });
    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }
    if (room.creatorId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el creador puede editar esta sala' });
      return;
    }

    const payload = UpdateRoomSchema.parse(req.body);

    if (payload.bookTitle !== undefined || payload.bookAuthor !== undefined) {
      await prisma.book.update({
        where: { id: room.bookId },
        data: {
          ...(payload.bookTitle !== undefined && { title: payload.bookTitle }),
          ...(payload.bookAuthor !== undefined && { author: payload.bookAuthor }),
        },
      });
    }

    const updated = await prisma.readingRoom.update({
      where: { id: roomId },
      data: {
        ...(payload.name !== undefined && { name: payload.name }),
        ...(payload.description !== undefined && { description: payload.description }),
        ...(payload.chapterProgress !== undefined && { chapterProgress: payload.chapterProgress }),
        ...(payload.isPrivate !== undefined && { isPrivate: payload.isPrivate }),
      },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    res.json({ success: true, data: serializeRoom(updated) });
  } catch (err) {
    next(err);
  }
};

export const deleteRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      res.status(400).json({ success: false, error: 'ID de sala inválido' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({ where: { id: roomId } });
    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }
    if (room.creatorId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el creador puede eliminar esta sala' });
      return;
    }

    await prisma.readingRoom.delete({ where: { id: roomId } });
    res.json({ success: true, data: { deletedRoomId: roomId } });
  } catch (err) {
    next(err);
  }
};

export const joinRoom = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      res.status(400).json({ success: false, error: 'ID de sala inválido' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({
      where: { id: roomId },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }

    const alreadyMember = room.creatorId === userId || room.memberIds.includes(userId);
    if (alreadyMember) {
      res.json({ success: true, data: { status: 'MEMBER', room: serializeRoom(room) } });
      return;
    }

    if (room.isPrivate) {
      const updated = room.pendingMemberIds.includes(userId)
        ? room
        : await prisma.readingRoom.update({
            where: { id: roomId },
            data: { pendingMemberIds: { push: userId } },
            include: {
              book: true,
              messages: { orderBy: { createdAt: 'asc' } },
            },
          });
      res.json({ success: true, data: { status: 'PENDING', room: serializeRoom(updated) } });
      return;
    }

    const updated = await prisma.readingRoom.update({
      where: { id: roomId },
      data: {
        memberIds: { push: userId },
        pendingMemberIds: room.pendingMemberIds.filter((id) => id !== userId),
      },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    await recordActivity({
      userId,
      type: 'ROOM_JOINED',
      content: `Se unió a la sala de lectura "${room.name}".`,
      roomId: room.id,
    });

    res.json({ success: true, data: { status: 'MEMBER', room: serializeRoom(updated) } });
  } catch (err) {
    next(err);
  }
};

export const respondRoomJoinRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = req.userId!;
    const roomId = Number(req.params.roomId);
    const targetUserId = Number(req.params.targetUserId);
    const { accept } = req.body as { accept?: boolean };

    if (!Number.isInteger(roomId) || roomId <= 0 || !Number.isInteger(targetUserId) || targetUserId <= 0) {
      res.status(400).json({ success: false, error: 'Parámetros de solicitud inválidos' });
      return;
    }

    const room = await prisma.readingRoom.findUnique({ where: { id: roomId } });
    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }
    if (room.creatorId !== adminId) {
      res.status(403).json({ success: false, error: 'Solo el administrador de la sala puede gestionar solicitudes' });
      return;
    }

    const nextPending = room.pendingMemberIds.filter((id) => id !== targetUserId);
    const nextMembers =
      accept && !room.memberIds.includes(targetUserId)
        ? [...room.memberIds, targetUserId]
        : room.memberIds;

    const updated = await prisma.readingRoom.update({
      where: { id: roomId },
      data: {
        memberIds: nextMembers,
        pendingMemberIds: nextPending,
      },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (accept && !room.memberIds.includes(targetUserId)) {
      await recordActivity({
        userId: targetUserId,
        type: 'ROOM_JOINED',
        content: `Se unió a la sala privada "${room.name}".`,
        roomId: room.id,
      });
    }

    res.json({ success: true, data: serializeRoom(updated) });
  } catch (err) {
    next(err);
  }
};

export const postRoomMessage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    const { content } = req.body as { content: string };

    const room = await prisma.readingRoom.findUnique({
      where: { id: roomId },
      include: { book: true },
    });
    if (!room || !content?.trim()) {
      res.status(400).json({ success: false, error: 'Mensaje inválido' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }

    const wasMember = room.memberIds.includes(userId);
    if (!wasMember) {
      await prisma.readingRoom.update({
        where: { id: roomId },
        data: { memberIds: { push: userId } },
      });
      await recordActivity({
        userId,
        type: 'ROOM_JOINED',
        content: `Se unió a la sala de lectura "${room.name}".`,
        roomId: room.id,
      });
    }

    await prisma.roomMessage.create({
      data: {
        roomId,
        userId,
        userName: `${user.name} ${user.lastName || ''}`.trim(),
        userAvatar: user.profilePhoto || '',
        content: content.trim(),
      },
    });

    const updatedRoom = await prisma.readingRoom.findUnique({
      where: { id: roomId },
      include: {
        book: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    res.status(201).json({ success: true, data: updatedRoom ? serializeRoom(updatedRoom) : null });
  } catch (err) {
    next(err);
  }
};

export const getUnreadChatsSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const messages = await prisma.directMessage.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      orderBy: { createdAt: 'asc' },
    });

    const unreadByFriend: Record<number, number> = {};
    const lastMessageByFriend: Record<number, { content: string; createdAt: string }> = {};

    for (const m of messages) {
      const otherId = m.senderId === userId ? m.receiverId : m.senderId;
      lastMessageByFriend[otherId] = {
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      };
      if (m.receiverId === userId && !m.read) {
        unreadByFriend[otherId] = (unreadByFriend[otherId] || 0) + 1;
      }
    }

    const unreadChatsCount = Object.keys(unreadByFriend).length;
    res.json({
      success: true,
      data: { unreadChatsCount, unreadByFriend, lastMessageByFriend },
    });
  } catch (err) {
    next(err);
  }
};

export const getChatMessages = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const friendId = Number(req.params.friendId);

    await prisma.directMessage.updateMany({
      where: { senderId: friendId, receiverId: userId, read: false },
      data: { read: true },
    });

    const messages = await prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: friendId },
          { senderId: friendId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({
      success: true,
      data: messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        receiverId: m.receiverId,
        content: m.content,
        ...(m.imageUrl && { imageUrl: m.imageUrl }),
        ...(m.fileAttachment && { fileAttachment: m.fileAttachment }),
        ...(m.roomInvite && { roomInvite: m.roomInvite }),
        ...(m.bookRecommendation && { bookRecommendation: m.bookRecommendation }),
        read: m.read,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
};

export const sendChatMessage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const friendId = Number(req.params.friendId);
    const { content, roomId, bookId, imageUrl, fileAttachment } = req.body as {
      content?: string;
      roomId?: number;
      bookId?: number;
      imageUrl?: string;
      fileAttachment?: {
        name: string;
        size: string;
        dataUrl?: string;
        mimeType?: string;
        kind?: 'document' | 'audio';
        durationSec?: number;
      };
    };

    const [room, book] = await Promise.all([
      roomId
        ? prisma.readingRoom.findUnique({ where: { id: roomId }, include: { book: true } })
        : Promise.resolve(null),
      bookId ? prisma.book.findUnique({ where: { id: bookId } }) : Promise.resolve(null),
    ]);

    const isAudioAttachment =
      fileAttachment?.kind === 'audio' ||
      Boolean(fileAttachment?.mimeType?.startsWith('audio/')) ||
      Boolean(fileAttachment?.dataUrl?.startsWith('data:audio/'));

    const resolvedContent =
      content?.trim() ||
      (room
        ? `Te invito a unirte a la sala "${room.name}"`
        : book
          ? `Te recomiendo leer "${book.title}"`
          : imageUrl
            ? '📷 Foto adjunta'
            : fileAttachment
              ? isAudioAttachment
                ? `🎧 Audio: ${fileAttachment.name}`
                : `📄 Documento: ${fileAttachment.name}`
              : '');

    const roomInvite = room
      ? {
          roomId: room.id,
          roomName: room.name,
          bookTitle: room.book.title,
          coverUrl: room.book.coverUrl,
        }
      : undefined;

    const bookRecommendation = book
      ? {
          bookTitle: book.title,
          bookAuthor: book.author,
          coverUrl: book.coverUrl,
        }
      : undefined;

    const newMsg = await prisma.directMessage.create({
      data: {
        senderId: userId,
        receiverId: friendId,
        read: false,
        content: resolvedContent,
        imageUrl: imageUrl || null,
        fileAttachment: fileAttachment ? (fileAttachment as Prisma.InputJsonValue) : Prisma.JsonNull,
        roomInvite: roomInvite ? (roomInvite as Prisma.InputJsonValue) : Prisma.JsonNull,
        bookRecommendation: bookRecommendation
          ? (bookRecommendation as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
    });

    if (book) {
      await recordActivity({
        userId,
        type: 'BOOK_RECOMMENDATION',
        content: `Recomendó leer "${book.title}" de ${book.author}.`,
        bookId: book.id,
        rating: 5,
      });
    }

    res.status(201).json({
      success: true,
      data: {
        id: newMsg.id,
        senderId: newMsg.senderId,
        receiverId: newMsg.receiverId,
        content: newMsg.content,
        ...(newMsg.imageUrl && { imageUrl: newMsg.imageUrl }),
        ...(newMsg.fileAttachment && { fileAttachment: newMsg.fileAttachment }),
        ...(newMsg.roomInvite && { roomInvite: newMsg.roomInvite }),
        ...(newMsg.bookRecommendation && { bookRecommendation: newMsg.bookRecommendation }),
        read: newMsg.read,
        createdAt: newMsg.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getSyncSnapshot = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId!;
    const rawChatFriendId = Number(req.query.chatFriendId);
    const chatFriendId =
      Number.isInteger(rawChatFriendId) && rawChatFriendId > 0 ? rawChatFriendId : null;

    if (chatFriendId) {
      await prisma.directMessage.updateMany({
        where: { senderId: chatFriendId, receiverId: userId, read: false },
        data: { read: true },
      });
    }

    const [
      user,
      rawUserBooks,
      imageActivities,
      allFriendRequests,
      allRooms,
      allDirectMessages,
    ] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.userBook.findMany({
        where: { userId },
        include: { book: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.activityPost.findMany({
        where: { userId, imageUrl: { not: null } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.friendRequest.findMany({
        where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.readingRoom.findMany({
        include: {
          book: true,
          messages: { orderBy: { createdAt: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.directMessage.findMany({
        where: { OR: [{ senderId: userId }, { receiverId: userId }] },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }

    // 1. Perfil y libros del usuario (misma fuente única para Mis Libros y Estantería Personal)
    const userBooks = rawUserBooks.map((ub) => ({
      id: ub.id,
      userId: ub.userId,
      bookId: ub.bookId,
      status: ub.status,
      progress: ub.progress,
      rating: ub.rating,
      book: serializeBook(ub.book),
    }));

    const completedBooks = userBooks.filter((ub) => ub.status === 'COMPLETED');
    const booksRead = completedBooks.length;
    const pagesRead = completedBooks.reduce((sum, ub) => sum + (ub.book.pages || 0), 0);
    const uploadedImages = imageActivities
      .filter((a) => Boolean(a.imageUrl))
      .map((a) => ({
        id: a.id,
        imageUrl: a.imageUrl!,
        content: a.content,
        createdAt: a.createdAt.toISOString(),
      }));

    const profile = {
      ...serializeDbUser(user),
      booksRead,
      pagesRead,
      userBooks,
      uploadedImages,
    };

    // 2. Amigos y solicitudes pendientes
    const acceptedRequests = allFriendRequests.filter((fr) => fr.status === 'ACCEPTED');
    const friendIds = Array.from(
      new Set(acceptedRequests.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId)))
    );
    const pendingFriendRequests = allFriendRequests.filter(
      (fr) => fr.toUserId === userId && fr.status === 'PENDING'
    );

    const pendingRoomRequesterIds = allRooms
      .filter((r) => r.creatorId === userId && r.pendingMemberIds.length > 0)
      .flatMap((r) => r.pendingMemberIds);

    const relatedUserIds = Array.from(
      new Set([
        userId,
        ...friendIds,
        ...pendingFriendRequests.map((fr) => fr.fromUserId),
        ...pendingRoomRequesterIds,
      ])
    );

    const [relatedUsers, rawActivities, friendBooks] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: relatedUserIds } }, orderBy: { id: 'asc' } }),
      prisma.activityPost.findMany({
        where: { userId: { in: Array.from(new Set([userId, ...friendIds])) } },
        include: {
          book: true,
          room: { include: { book: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      friendIds.length > 0
        ? prisma.userBook.findMany({
            where: {
              userId: { in: friendIds },
              status: { not: 'ABANDONED' },
            },
            include: { book: true },
            orderBy: { updatedAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    const userById = new Map(relatedUsers.map((u) => [u.id, u]));

    const friends = friendIds
      .map((fid) => userById.get(fid))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map(serializeDbUser);

    const pendingRequests = pendingFriendRequests
      .map((fr) => {
        const fromUser = userById.get(fr.fromUserId);
        if (!fromUser) return null;
        return {
          id: fr.id,
          fromUser: {
            id: fromUser.id,
            name: `${fromUser.name} ${fromUser.lastName || ''}`.trim(),
            username: fromUser.username,
            profilePhoto: fromUser.profilePhoto || undefined,
            bio: fromUser.bio || undefined,
          },
          createdAt: fr.createdAt.toISOString(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    // 3. Muro unificado (propias + amigos)
    const resolveFeedUser = (uid: number) => {
      const u = userById.get(uid);
      if (!u) {
        return { id: uid, name: 'Lector', username: `lector_${uid}`, profilePhoto: undefined };
      }
      return {
        id: u.id,
        name: `${u.name} ${u.lastName || ''}`.trim(),
        username: u.username,
        profilePhoto: u.profilePhoto || undefined,
      };
    };

    const seenBookKeys = new Set<string>();
    const seenRoomKeys = new Set<string>();
    const feedItems: Array<{
      id: number;
      userId: number;
      type: string;
      content: string;
      imageUrl: string | null;
      book?: ReturnType<typeof serializeBook>;
      room?: ReturnType<typeof buildRoomSummary>;
      progress?: number;
      rating?: number;
      likes: number;
      likedByMe: boolean;
      savedByMe: boolean;
      createdAt: string;
      user: { id: number; name: string; username: string; profilePhoto?: string };
    }> = [];

    for (const act of rawActivities) {
      if (act.type === 'ROOM_JOINED') {
        if (!act.room) continue;
        seenRoomKeys.add(`${act.userId}:${act.room.id}`);
      }
      if (act.book) {
        seenBookKeys.add(`${act.userId}:${act.book.id}`);
      }
      const likedIds = Array.isArray(act.likedByIds) ? act.likedByIds : [];
      const savedIds = Array.isArray(act.savedByIds) ? act.savedByIds : [];
      feedItems.push({
        id: act.id,
        userId: act.userId,
        type: act.type,
        content: act.content,
        imageUrl: act.imageUrl,
        ...(act.book && { book: serializeBook(act.book) }),
        ...(act.room && { room: buildRoomSummary(act.room) }),
        ...(act.progress !== null && { progress: act.progress }),
        ...(act.rating !== null && { rating: act.rating }),
        likes: likedIds.length || act.likes,
        likedByMe: likedIds.includes(userId),
        savedByMe: savedIds.includes(userId),
        createdAt: act.createdAt.toISOString(),
        user: resolveFeedUser(act.userId),
      });
    }

    for (const ub of friendBooks) {
      const key = `${ub.userId}:${ub.book.id}`;
      if (seenBookKeys.has(key)) continue;
      seenBookKeys.add(key);

      const type: ActivityType =
        ub.status === 'COMPLETED'
          ? 'BOOK_COMPLETED'
          : ub.status === 'READING'
            ? 'BOOK_READING'
            : 'BOOK_FAVORITE';
      const content =
        ub.status === 'COMPLETED'
          ? `Ha terminado de leer "${ub.book.title}" de ${ub.book.author}.`
          : ub.status === 'READING'
            ? `Está leyendo "${ub.book.title}" de ${ub.book.author}.`
            : `Quiere leer "${ub.book.title}" de ${ub.book.author}.`;

      feedItems.push({
        id: 1000000 + ub.id,
        userId: ub.userId,
        type,
        content,
        imageUrl: null,
        book: serializeBook(ub.book),
        progress: ub.progress,
        rating: ub.rating || (ub.status === 'COMPLETED' ? 5 : undefined),
        likes: 0,
        likedByMe: false,
        savedByMe: false,
        createdAt: ub.updatedAt.toISOString(),
        user: resolveFeedUser(ub.userId),
      });
    }

    for (const room of allRooms) {
      const friendParticipants = Array.from(
        new Set([room.creatorId, ...room.memberIds])
      ).filter((uid) => friendIds.includes(uid));

      for (const fid of friendParticipants) {
        const key = `${fid}:${room.id}`;
        if (seenRoomKeys.has(key)) continue;
        seenRoomKeys.add(key);

        const isCreator = room.creatorId === fid;
        feedItems.push({
          id: 2000000 + room.id * 1000 + fid,
          userId: fid,
          type: 'ROOM_JOINED',
          content: isCreator
            ? `Creó la sala de lectura "${room.name}" sobre "${room.book.title}".`
            : `Participa en la sala de lectura "${room.name}".`,
          imageUrl: null,
          room: buildRoomSummary(room),
          likes: 0,
          likedByMe: false,
          savedByMe: false,
          createdAt: room.createdAt.toISOString(),
          user: resolveFeedUser(fid),
        });
      }
    }

    feedItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // 4. Salas y solicitudes reales de acceso a salas privadas para el admin
    const rooms = allRooms.map(serializeRoom);
    const roomJoinRequests: Array<{
      id: string;
      roomId: number;
      roomName: string;
      userId: number;
      userName: string;
      username: string;
      avatar: string;
    }> = [];

    for (const r of allRooms) {
      if (r.creatorId !== userId || !r.pendingMemberIds.length) continue;
      for (const requesterId of r.pendingMemberIds) {
        const reqUser = userById.get(requesterId);
        if (!reqUser) continue;
        const fullName = `${reqUser.name} ${reqUser.lastName || ''}`.trim();
        roomJoinRequests.push({
          id: `${r.id}:${reqUser.id}`,
          roomId: r.id,
          roomName: r.name,
          userId: reqUser.id,
          userName: fullName,
          username: reqUser.username,
          avatar:
            reqUser.profilePhoto ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}`,
        });
      }
    }

    // 5. Resumen de chats no leídos + mensajes del chat activo
    const unreadByFriend: Record<number, number> = {};
    const lastMessageByFriend: Record<number, { content: string; createdAt: string }> = {};

    for (const m of allDirectMessages) {
      const otherId = m.senderId === userId ? m.receiverId : m.senderId;
      lastMessageByFriend[otherId] = {
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      };
      if (m.receiverId === userId && !m.read) {
        unreadByFriend[otherId] = (unreadByFriend[otherId] || 0) + 1;
      }
    }

    const activeChatMessages = chatFriendId
      ? allDirectMessages
          .filter(
            (m) =>
              (m.senderId === userId && m.receiverId === chatFriendId) ||
              (m.senderId === chatFriendId && m.receiverId === userId)
          )
          .map((m) => ({
            id: m.id,
            senderId: m.senderId,
            receiverId: m.receiverId,
            content: m.content,
            ...(m.imageUrl && { imageUrl: m.imageUrl }),
            ...(m.fileAttachment && { fileAttachment: m.fileAttachment }),
            ...(m.roomInvite && { roomInvite: m.roomInvite }),
            ...(m.bookRecommendation && { bookRecommendation: m.bookRecommendation }),
            read: m.read,
            createdAt: m.createdAt.toISOString(),
          }))
      : null;

    res.json({
      success: true,
      data: {
        syncedAt: new Date().toISOString(),
        profile,
        feed: feedItems,
        books: userBooks,
        friends,
        pendingRequests,
        discover: [],
        rooms,
        roomJoinRequests,
        unreadChatsCount: Object.keys(unreadByFriend).length,
        unreadByFriend,
        lastMessageByFriend,
        activeChatFriendId: chatFriendId,
        activeChatMessages,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const downloadAndroidApk = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const directEnvUrl = process.env.ANDROID_APK_URL?.trim();
    if (directEnvUrl) {
      res.redirect(302, directEnvUrl);
      return;
    }

    const repoSlug = process.env.GITHUB_REPO?.trim() || 'oscarmangutduran/AmigoLector';
    const fallbackUrl = `https://github.com/${repoSlug}/releases/latest`;
    const ghToken = process.env.GITHUB_TOKEN?.trim();

    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'AmigoLector-Server',
      ...(ghToken ? { Authorization: `Bearer ${ghToken}` } : {}),
    };

    // Obtener el último release y localizar automáticamente el asset amigolector-v*.apk
    const releaseResp = await fetch(`https://api.github.com/repos/${repoSlug}/releases/latest`, {
      headers: ghHeaders,
    });

    if (!releaseResp.ok) {
      res.redirect(302, fallbackUrl);
      return;
    }

    const releaseJson: any = await releaseResp.json();
    const apkAsset = Array.isArray(releaseJson?.assets)
      ? releaseJson.assets.find((a: any) => typeof a?.name === 'string' && a.name.endsWith('.apk'))
      : null;

    if (!apkAsset) {
      res.redirect(302, fallbackUrl);
      return;
    }

    // Si hay token (repo privado), obtener la URL firmada del asset para descargar directamente
    if (ghToken && apkAsset.url) {
      const assetResp = await fetch(apkAsset.url, {
        redirect: 'manual',
        headers: {
          Authorization: `Bearer ${ghToken}`,
          Accept: 'application/octet-stream',
          'User-Agent': 'AmigoLector-Server',
        },
      });

      const signedLocation = assetResp.headers.get('location');
      if (signedLocation) {
        res.redirect(302, signedLocation);
        return;
      }
    }

    if (apkAsset.browser_download_url) {
      res.redirect(302, apkAsset.browser_download_url);
      return;
    }

    res.redirect(302, fallbackUrl);
  } catch (err) {
    next(err);
  }
};
