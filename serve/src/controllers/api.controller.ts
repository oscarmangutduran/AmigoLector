import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../models/prisma';
import { store } from '../models/store';
import { AuthRequest, createToken } from '../middlewares/auth.middleware';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../services/email.service';

let usersSeeded = false;

async function ensureUsersSeeded(): Promise<void> {
  if (usersSeeded) return;
  const count = await prisma.user.count();
  if (count === 0) {
    for (const u of store.db.users) {
      const hashed = await bcrypt.hash(u.passwordHash || '123456', 10);
      await prisma.user.create({
        data: {
          email: u.email,
          username: u.username,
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
  email: z.string().email(),
  password: z.string().min(1),
});

const RegisterSchema = z.object({
  name: z.string().trim().min(1),
  username: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(4),
});

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(1).optional(),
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

export const googleDemoLogin = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureUsersSeeded();
    const user = await prisma.user.findFirst({ orderBy: { id: 'asc' } });
    if (!user) {
      res.status(404).json({ success: false, error: 'Usuario no encontrado' });
      return;
    }
    const token = createToken(user.id);
    res.json({ success: true, data: { token, user: serializeDbUser(user) } });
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
        ...(payload.name !== undefined && { name: payload.name }),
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

export const getFeed = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const accepted = store.db.friendRequests.filter(
    (fr) => fr.status === 'ACCEPTED' && (fr.fromUserId === userId || fr.toUserId === userId)
  );
  const friendIds = accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId));

  const enriched = store.db.activities
    .filter((act) => friendIds.includes(act.userId))
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((act) => {
      const author = store.db.users.find((u) => u.id === act.userId) || store.db.users[0];
      return {
        ...act,
        user: {
          id: author.id,
          name: `${author.name} ${author.lastName || ''}`.trim(),
          username: author.username,
          profilePhoto: author.profilePhoto,
        },
      };
    });

  res.json({ success: true, data: enriched });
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
    if (payload.status !== undefined) {
      ub.status = payload.status;
      if (payload.status === 'COMPLETED') ub.progress = 100;
    }
    if (payload.progress !== undefined) ub.progress = payload.progress;
    if (payload.rating !== undefined) ub.rating = payload.rating;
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

    const discover = allDbUsers
      .filter((u) => u.id !== userId && !friendIds.includes(u.id))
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
  const existing = store.db.friendRequests.find(
    (fr) =>
      (fr.fromUserId === userId && fr.toUserId === toUserId) ||
      (fr.fromUserId === toUserId && fr.toUserId === userId)
  );
  if (existing) {
    existing.status = 'ACCEPTED';
  } else {
    store.db.friendRequests.push({
      id: Math.max(0, ...store.db.friendRequests.map((f) => f.id)) + 1,
      fromUserId: userId,
      toUserId,
      status: 'ACCEPTED',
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
    store.save();
    res.status(201).json({ success: true, data: newRoom });
  } catch (err) {
    next(err);
  }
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
    if (!room.memberIds.includes(userId)) {
      room.memberIds.push(userId);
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

export const getChatMessages = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const friendId = Number(req.params.friendId);
  const messages = store.db.directMessages.filter(
    (m) =>
      (m.senderId === userId && m.receiverId === friendId) ||
      (m.senderId === friendId && m.receiverId === userId)
  );
  res.json({ success: true, data: messages });
};

export const sendChatMessage = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const friendId = Number(req.params.friendId);
  const { content, roomId, bookId } = req.body as {
    content?: string;
    roomId?: number;
    bookId?: number;
  };

  const room = roomId ? store.db.rooms.find((r) => r.id === roomId) : undefined;
  const book = bookId ? store.db.books.find((b) => b.id === bookId) : undefined;

  const newMsg = {
    id: Date.now(),
    senderId: userId,
    receiverId: friendId,
    content: content?.trim() || (room ? `Te invito a unirte a la sala "${room.name}"` : `Te recomiendo leer "${book?.title}"`),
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
  store.save();
  res.status(201).json({ success: true, data: newMsg });
};
