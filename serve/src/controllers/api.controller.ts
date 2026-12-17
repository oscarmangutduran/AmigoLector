import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../models/prisma';
import { store } from '../models/store';
import { ActivityPost, ActivityType, Book, ReadingRoom } from '../types/models';
import { AuthRequest, createToken } from '../middlewares/auth.middleware';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../services/email.service';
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
        for (const u of store.db.users) {
          const hashed = await bcrypt.hash(u.passwordHash || '123456', 10);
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

const AddBookSchema = z.object({
  title: z.string().trim().min(1),
  author: z.string().trim().min(1),
  genre: z.string().trim().optional().default('Ficción Literaria'),
  pages: z.number().int().min(1).optional().default(250),
  coverUrl: z.string().optional(),
  status: z.enum(['WANT_TO_READ', 'READING', 'COMPLETED', 'ABANDONED']).optional().default('READING'),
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
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) {
      res.status(401).json({ success: false, error: 'Credenciales inválidas' });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Credenciales inválidas' });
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

    const emailSent = await sendWelcomeEmail(cleanEmail, name.trim());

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

    res.json({ success: true, data: { message: 'Contraseña actualizada correctamente' } });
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
    sendWelcomeEmail(cleanEmail, displayName).catch(() => {});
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
        'Google OAuth no está configurado en el servidor. Añade GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en serve/.env.',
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
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }
    const userBooks = store.db.userBooks.filter((ub) => ub.userId === userId);
    const completedBooks = userBooks.filter((ub) => ub.status === 'COMPLETED');
    const booksRead = completedBooks.length;
    const pagesRead = completedBooks.reduce((sum, ub) => sum + (ub.book.pages || 0), 0);

    const uploadedImages = store.db.activities
      .filter((a) => a.userId === userId && Boolean(a.imageUrl))
      .map((a) => ({
        id: a.id,
        imageUrl: a.imageUrl!,
        content: a.content,
        createdAt: a.createdAt,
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

function buildRoomSummary(room: ReadingRoom) {
  return {
    id: room.id,
    name: room.name,
    chapterProgress: room.chapterProgress,
    isPrivate: room.isPrivate,
    memberCount: room.memberIds.length,
    book: { ...room.book },
  };
}

function recordActivity(input: {
  userId: number;
  type: ActivityType;
  content: string;
  imageUrl?: string | null;
  book?: Book;
  room?: ReadingRoom;
  progress?: number;
  rating?: number;
}): ActivityPost {
  const newActivity: ActivityPost = {
    id: Math.max(0, ...store.db.activities.map((a) => a.id)) + 1,
    userId: input.userId,
    type: input.type,
    content: input.content,
    imageUrl: input.imageUrl ?? null,
    ...(input.book && { book: { ...input.book } }),
    ...(input.room && { room: buildRoomSummary(input.room) }),
    ...(input.progress !== undefined && { progress: input.progress }),
    ...(input.rating !== undefined && { rating: input.rating }),
    likes: 0,
    createdAt: new Date().toISOString(),
  };
  store.db.activities.unshift(newActivity);
  return newActivity;
}

export const getFeed = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const accepted = store.db.friendRequests.filter(
      (fr) => fr.status === 'ACCEPTED' && (fr.fromUserId === userId || fr.toUserId === userId)
    );
    const friendIds = Array.from(
      new Set(accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId)))
    );

    if (friendIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    const dbUsers = await prisma.user.findMany({
      where: { id: { in: friendIds } },
    });
    const userMap = new Map<
      number,
      { id: number; name: string; username: string; profilePhoto?: string }
    >();

    for (const u of dbUsers) {
      userMap.set(u.id, {
        id: u.id,
        name: `${u.name} ${u.lastName || ''}`.trim(),
        username: u.username,
        profilePhoto: u.profilePhoto || undefined,
      });
    }
    for (const u of store.db.users) {
      if (friendIds.includes(u.id) && !userMap.has(u.id)) {
        userMap.set(u.id, {
          id: u.id,
          name: `${u.name} ${u.lastName || ''}`.trim(),
          username: u.username,
          profilePhoto: u.profilePhoto || undefined,
        });
      }
    }

    const roomsById = new Map<number, ReadingRoom>(store.db.rooms.map((r) => [r.id, r]));

    // 1. Actividades explícitas registradas por amigos agregados
    const explicitActivities: ActivityPost[] = [];
    const seenBookKeys = new Set<string>();
    const seenRoomKeys = new Set<string>();

    for (const act of store.db.activities) {
      if (!friendIds.includes(act.userId)) continue;
      if (act.type === 'ROOM_JOINED' && act.room) {
        const liveRoom = roomsById.get(act.room.id);
        if (!liveRoom) continue; // omitir salas eliminadas
        seenRoomKeys.add(`${act.userId}:${liveRoom.id}`);
        explicitActivities.push({
          ...act,
          room: buildRoomSummary(liveRoom),
        });
        continue;
      }
      if (act.book) {
        seenBookKeys.add(`${act.userId}:${act.book.id}`);
      }
      explicitActivities.push(act);
    }

    // 2. Actividad derivada de libros ya existentes en la biblioteca de los amigos
    const derivedActivities: ActivityPost[] = [];
    for (const ub of store.db.userBooks) {
      if (!friendIds.includes(ub.userId)) continue;
      if (ub.status === 'ABANDONED') continue;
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

      derivedActivities.push({
        id: 1000000 + ub.id,
        userId: ub.userId,
        type,
        content,
        book: { ...ub.book },
        progress: ub.progress,
        rating: ub.rating || (ub.status === 'COMPLETED' ? 5 : undefined),
        likes: 0,
        createdAt: new Date(Date.now() - (1000 + ub.id) * 60 * 1000).toISOString(),
      });
    }

    // 3. Actividad derivada de salas de lectura creadas o en las que participan los amigos
    for (const room of store.db.rooms) {
      const friendParticipants = Array.from(
        new Set([room.creatorId, ...room.memberIds])
      ).filter((uid) => friendIds.includes(uid));

      for (const fid of friendParticipants) {
        const key = `${fid}:${room.id}`;
        if (seenRoomKeys.has(key)) continue;
        seenRoomKeys.add(key);

        const isCreator = room.creatorId === fid;
        derivedActivities.push({
          id: 2000000 + room.id * 1000 + fid,
          userId: fid,
          type: 'ROOM_JOINED',
          content: isCreator
            ? `Creó la sala de lectura "${room.name}" sobre "${room.book.title}".`
            : `Participa en la sala de lectura "${room.name}".`,
          room: buildRoomSummary(room),
          likes: 0,
          createdAt: new Date(Date.now() - (2000 + room.id) * 60 * 1000).toISOString(),
        });
      }
    }

    const enriched = [...explicitActivities, ...derivedActivities]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((act) => {
        const author = userMap.get(act.userId) || {
          id: act.userId,
          name: 'Lector',
          username: `lector_${act.userId}`,
          profilePhoto: undefined,
        };
        return {
          ...act,
          user: author,
        };
      });

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
};

export const createPost = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const { content, imageUrl, bookId, rating } = CreatePostSchema.parse(req.body);
    if (!content.trim() && !imageUrl) {
      res.status(400).json({ success: false, error: 'Incluye un texto o una imagen para publicar.' });
      return;
    }

    const book = bookId ? store.db.books.find((b) => b.id === bookId) : undefined;
    const newPost = {
      id: Math.max(0, ...store.db.activities.map((a) => a.id)) + 1,
      userId,
      type: book ? ('BOOK_RECOMMENDATION' as const) : ('USER_POST' as const),
      content: content.trim(),
      imageUrl: imageUrl || null,
      book,
      rating,
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    store.db.activities.unshift(newPost);
    store.save();
    res.status(201).json({ success: true, data: newPost });
  } catch (err) {
    next(err);
  }
};

export const getBooks = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const myBooks = store.db.userBooks.filter((ub) => ub.userId === userId);
  res.json({ success: true, data: myBooks });
};

export const addBook = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const { title, author, genre, pages, coverUrl, status } = AddBookSchema.parse(req.body);
    const newBookId = Math.max(0, ...store.db.books.map((b) => b.id)) + 1;
    const book = {
      id: newBookId,
      title,
      author,
      genre,
      pages,
      coverUrl:
        coverUrl ||
        'https://covers.openlibrary.org/b/id/8231990-M.jpg',
    };
    store.db.books.push(book);

    const newUserBook = {
      id: Math.max(0, ...store.db.userBooks.map((ub) => ub.id)) + 1,
      userId,
      bookId: book.id,
      status,
      progress: status === 'COMPLETED' ? 100 : 0,
      rating: status === 'COMPLETED' ? 5 : 0,
      book,
    };
    store.db.userBooks.unshift(newUserBook);
    if (status !== 'ABANDONED') {
      recordActivity({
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
        book,
        progress: newUserBook.progress,
        rating: newUserBook.rating || undefined,
      });
    }
    store.save();
    res.status(201).json({ success: true, data: newUserBook });
  } catch (err) {
    next(err);
  }
};

export const updateUserBook = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const id = Number(req.params.id);
    const payload = UpdateUserBookSchema.parse(req.body);
    const ub = store.db.userBooks.find((item) => item.id === id && item.userId === userId);
    if (!ub) {
      res.status(404).json({ success: false, error: 'Libro no encontrado' });
      return;
    }
    const prevStatus = ub.status;
    const prevProgress = ub.progress;
    const prevRating = ub.rating;

    if (payload.status !== undefined) {
      ub.status = payload.status;
      if (payload.status === 'COMPLETED') ub.progress = 100;
    }
    if (payload.progress !== undefined) ub.progress = payload.progress;
    if (payload.rating !== undefined) ub.rating = payload.rating;

    if (ub.status === 'COMPLETED' && prevStatus !== 'COMPLETED') {
      recordActivity({
        userId,
        type: 'BOOK_COMPLETED',
        content: `Ha terminado de leer "${ub.book.title}" de ${ub.book.author}.`,
        book: ub.book,
        progress: 100,
        rating: ub.rating || 5,
      });
    } else if (payload.rating === 5 && prevRating !== 5) {
      recordActivity({
        userId,
        type: 'BOOK_FAVORITE',
        content: `Marcó "${ub.book.title}" con 5 estrellas.`,
        book: ub.book,
        rating: 5,
      });
    } else if (
      ub.status === 'READING' &&
      (prevStatus !== 'READING' || ub.progress !== prevProgress)
    ) {
      const existingReading = store.db.activities.find(
        (a) => a.userId === userId && a.type === 'BOOK_READING' && a.book?.id === ub.book.id
      );
      if (existingReading) {
        existingReading.progress = ub.progress;
        existingReading.content = `Lleva un ${ub.progress}% de "${ub.book.title}".`;
        existingReading.createdAt = new Date().toISOString();
      } else {
        recordActivity({
          userId,
          type: 'BOOK_READING',
          content: `Está leyendo "${ub.book.title}" (${ub.progress}%).`,
          book: ub.book,
          progress: ub.progress,
        });
      }
    }

    store.save();
    res.json({ success: true, data: ub });
  } catch (err) {
    next(err);
  }
};

export const deleteUserBook = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const id = Number(req.params.id);
  store.db.userBooks = store.db.userBooks.filter((item) => !(item.id === id && item.userId === userId));
  store.save();
  res.json({ success: true });
};

export const getFriendsData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const accepted = store.db.friendRequests.filter(
      (fr) => fr.status === 'ACCEPTED' && (fr.fromUserId === userId || fr.toUserId === userId)
    );
    const friendIds = accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId));

    const allDbUsers = await prisma.user.findMany();
    const friends = allDbUsers.filter((u) => friendIds.includes(u.id)).map(serializeDbUser);

    const pendingRequests = store.db.friendRequests
      .filter((fr) => fr.toUserId === userId && fr.status === 'PENDING')
      .map((fr) => {
        const fromUser =
          allDbUsers.find((u) => u.id === fr.fromUserId) ||
          allDbUsers[0];
        return {
          id: fr.id,
          fromUser: {
            id: fromUser.id,
            name: `${fromUser.name} ${fromUser.lastName || ''}`.trim(),
            username: fromUser.username,
            profilePhoto: fromUser.profilePhoto,
            bio: fromUser.bio,
          },
          createdAt: fr.createdAt,
        };
      });

    const pendingUserIds = store.db.friendRequests
      .filter(
        (fr) =>
          fr.status === 'PENDING' && (fr.fromUserId === userId || fr.toUserId === userId)
      )
      .map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId));

    const discover = allDbUsers
      .filter(
        (u) =>
          u.id !== userId &&
          !friendIds.includes(u.id) &&
          !pendingUserIds.includes(u.id)
      )
      .map(serializeDbUser);

    res.json({ success: true, data: { friends, pendingRequests, discover } });
  } catch (err) {
    next(err);
  }
};

export const respondFriendRequest = (req: AuthRequest, res: Response): void => {
  const id = Number(req.params.id);
  const { accept } = req.body as { accept: boolean };
  const fr = store.db.friendRequests.find((item) => item.id === id);
  if (!fr) {
    res.status(404).json({ success: false, error: 'Solicitud no encontrada' });
    return;
  }
  fr.status = accept ? 'ACCEPTED' : 'REJECTED';
  store.save();
  res.json({ success: true, data: fr });
};

export const sendFriendRequest = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const toUserId = Number(req.body.toUserId);
  if (!toUserId || toUserId === userId) {
    res.status(400).json({ success: false, error: 'Usuario destino inválido' });
    return;
  }

  const existing = store.db.friendRequests.find(
    (fr) =>
      (fr.fromUserId === userId && fr.toUserId === toUserId) ||
      (fr.fromUserId === toUserId && fr.toUserId === userId)
  );

  if (existing) {
    if (existing.status === 'PENDING' && existing.fromUserId === toUserId) {
      existing.status = 'ACCEPTED';
    } else if (existing.status === 'REJECTED') {
      existing.fromUserId = userId;
      existing.toUserId = toUserId;
      existing.status = 'PENDING';
      existing.createdAt = new Date().toISOString();
    }
  } else {
    store.db.friendRequests.push({
      id: Math.max(0, ...store.db.friendRequests.map((f) => f.id)) + 1,
      fromUserId: userId,
      toUserId,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    });
  }
  store.save();
  res.status(201).json({ success: true });
};

export const removeFriend = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const friendId = Number(req.params.friendId);
  store.db.friendRequests = store.db.friendRequests.filter(
    (fr) =>
      !(
        (fr.fromUserId === userId && fr.toUserId === friendId) ||
        (fr.fromUserId === friendId && fr.toUserId === userId)
      )
  );
  store.save();
  res.json({ success: true });
};

export const getRooms = (_req: AuthRequest, res: Response): void => {
  res.json({ success: true, data: store.db.rooms });
};

export const createRoom = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const { name, description, bookTitle, bookAuthor, isPrivate } = CreateRoomSchema.parse(req.body);
    const book = {
      id: Math.max(0, ...store.db.books.map((b) => b.id)) + 1,
      title: bookTitle,
      author: bookAuthor,
      genre: 'Ficción Literaria',
      pages: 300,
      coverUrl: 'https://covers.openlibrary.org/b/id/8259443-M.jpg',
    };
    store.db.books.push(book);
    const newRoom = {
      id: Math.max(0, ...store.db.rooms.map((r) => r.id)) + 1,
      name,
      description: description || 'Debate literario abierto para compartir impresiones.',
      isPrivate,
      chapterProgress: 'Lectura en curso • Capítulo 1',
      book,
      creatorId: userId,
      memberIds: [userId],
      messages: [],
    };
    store.db.rooms.unshift(newRoom);
    recordActivity({
      userId,
      type: 'ROOM_JOINED',
      content: `Creó la sala de lectura "${newRoom.name}" sobre "${book.title}".`,
      room: newRoom,
    });
    store.save();
    res.status(201).json({ success: true, data: newRoom });
  } catch (err) {
    next(err);
  }
};

export const updateRoom = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      res.status(400).json({ success: false, error: 'ID de sala inválido' });
      return;
    }
    const room = store.db.rooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ success: false, error: 'Sala no encontrada' });
      return;
    }
    if (room.creatorId !== userId) {
      res.status(403).json({ success: false, error: 'Solo el creador puede editar esta sala' });
      return;
    }
    const payload = UpdateRoomSchema.parse(req.body);
    if (payload.name !== undefined) room.name = payload.name;
    if (payload.description !== undefined) room.description = payload.description;
    if (payload.chapterProgress !== undefined) room.chapterProgress = payload.chapterProgress;
    if (payload.isPrivate !== undefined) room.isPrivate = payload.isPrivate;
    if (payload.bookTitle !== undefined) room.book.title = payload.bookTitle;
    if (payload.bookAuthor !== undefined) room.book.author = payload.bookAuthor;

    const storedBook = store.db.books.find((b) => b.id === room.book.id);
    if (storedBook) {
      if (payload.bookTitle !== undefined) storedBook.title = payload.bookTitle;
      if (payload.bookAuthor !== undefined) storedBook.author = payload.bookAuthor;
    }

    for (const act of store.db.activities) {
      if (act.type === 'ROOM_JOINED' && act.room?.id === room.id) {
        act.room = buildRoomSummary(room);
      }
    }

    store.save();
    res.json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
};

export const deleteRoom = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const roomId = Number(req.params.roomId);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    res.status(400).json({ success: false, error: 'ID de sala inválido' });
    return;
  }
  const idx = store.db.rooms.findIndex((r) => r.id === roomId);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Sala no encontrada' });
    return;
  }
  if (store.db.rooms[idx].creatorId !== userId) {
    res.status(403).json({ success: false, error: 'Solo el creador puede eliminar esta sala' });
    return;
  }
  store.db.rooms.splice(idx, 1);
  store.db.activities = store.db.activities.filter(
    (act) => !(act.type === 'ROOM_JOINED' && act.room?.id === roomId)
  );
  store.save();
  res.json({ success: true, data: { deletedRoomId: roomId } });
};

export const postRoomMessage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.userId!;
    const roomId = Number(req.params.roomId);
    const { content } = req.body as { content: string };
    const room = store.db.rooms.find((r) => r.id === roomId);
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
      room.memberIds.push(userId);
      recordActivity({
        userId,
        type: 'ROOM_JOINED',
        content: `Se unió a la sala de lectura "${room.name}".`,
        room,
      });
    }
    const msg = {
      id: Date.now(),
      roomId,
      userId,
      userName: `${user.name} ${user.lastName || ''}`.trim(),
      userAvatar: user.profilePhoto || '',
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };
    room.messages.push(msg);
    store.save();
    res.status(201).json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
};

export const getUnreadChatsSummary = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const unreadByFriend: Record<number, number> = {};
  const lastMessageByFriend: Record<number, { content: string; createdAt: string }> = {};

  for (const m of store.db.directMessages) {
    if (m.senderId !== userId && m.receiverId !== userId) continue;
    const otherId = m.senderId === userId ? m.receiverId : m.senderId;
    lastMessageByFriend[otherId] = {
      content: m.content,
      createdAt: m.createdAt,
    };
    if (m.receiverId === userId && m.read === false) {
      unreadByFriend[otherId] = (unreadByFriend[otherId] || 0) + 1;
    }
  }

  const unreadChatsCount = Object.keys(unreadByFriend).length;
  res.json({
    success: true,
    data: { unreadChatsCount, unreadByFriend, lastMessageByFriend },
  });
};

export const getChatMessages = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const friendId = Number(req.params.friendId);
  let changed = false;
  const messages = store.db.directMessages.filter(
    (m) =>
      (m.senderId === userId && m.receiverId === friendId) ||
      (m.senderId === friendId && m.receiverId === userId)
  );
  for (const m of messages) {
    if (m.senderId === friendId && m.receiverId === userId && m.read === false) {
      m.read = true;
      changed = true;
    }
  }
  if (changed) store.save();
  res.json({ success: true, data: messages });
};

export const sendChatMessage = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const friendId = Number(req.params.friendId);
  const { content, roomId, bookId, imageUrl, fileAttachment } = req.body as {
    content?: string;
    roomId?: number;
    bookId?: number;
    imageUrl?: string;
    fileAttachment?: { name: string; size: string; dataUrl?: string };
  };

  const room = roomId ? store.db.rooms.find((r) => r.id === roomId) : undefined;
  const book = bookId ? store.db.books.find((b) => b.id === bookId) : undefined;

  const newMsg = {
    id: Date.now(),
    senderId: userId,
    receiverId: friendId,
    read: false,
    content:
      content?.trim() ||
      (room
        ? `Te invito a unirte a la sala "${room.name}"`
        : book
          ? `Te recomiendo leer "${book.title}"`
          : imageUrl
            ? '📷 Imagen adjunta'
            : fileAttachment
              ? `📎 Archivo: ${fileAttachment.name}`
              : ''),
    ...(imageUrl && { imageUrl }),
    ...(fileAttachment && { fileAttachment }),
    ...(room && {
      roomInvite: {
        roomId: room.id,
        roomName: room.name,
        bookTitle: room.book.title,
        coverUrl: room.book.coverUrl,
      },
    }),
    ...(book && {
      bookRecommendation: {
        bookTitle: book.title,
        bookAuthor: book.author,
        coverUrl: book.coverUrl,
      },
    }),
    createdAt: new Date().toISOString(),
  };
  store.db.directMessages.push(newMsg);
  if (book) {
    recordActivity({
      userId,
      type: 'BOOK_RECOMMENDATION',
      content: `Recomendó leer "${book.title}" de ${book.author}.`,
      book,
      rating: 5,
    });
  }
  store.save();
  res.status(201).json({ success: true, data: newMsg });
};
