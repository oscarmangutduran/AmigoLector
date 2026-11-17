import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { store } from '../models/store';
import { AuthRequest, createToken } from '../middlewares/auth.middleware';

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

export const login = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { email, password } = LoginSchema.parse(req.body);
    const user = store.db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === password
    );
    if (!user) {
      res.status(401).json({ success: false, error: 'Credenciales inválidas' });
      return;
    }
    const token = createToken(user.id);
    const { passwordHash: _, ...safeUser } = user;
    res.json({ success: true, data: { token, user: safeUser } });
  } catch (err) {
    next(err);
  }
};

export const register = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { name, username, email, password } = RegisterSchema.parse(req.body);
    const exists = store.db.users.some(
      (u) => u.email.toLowerCase() === email.toLowerCase() || u.username.toLowerCase() === username.toLowerCase()
    );
    if (exists) {
      res.status(400).json({ success: false, error: 'El correo o nombre de usuario ya está registrado' });
      return;
    }
    const newId = Math.max(0, ...store.db.users.map((u) => u.id)) + 1;
    const newUser = {
      id: newId,
      email,
      username: username.replace(/^@/, ''),
      passwordHash: password,
      name,
      location: 'España',
      bio: 'Nuevo lector en AmigoLector.',
      profilePhoto: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=C85A32&color=FFFFFF`,
      readingChallengeGoal: 12,
      favoriteGenres: ['Novela', 'Ficción'],
    };
    store.db.users.push(newUser);
    store.save();
    const token = createToken(newUser.id);
    const { passwordHash: _, ...safeUser } = newUser;
    res.status(201).json({ success: true, data: { token, user: safeUser } });
  } catch (err) {
    next(err);
  }
};

export const googleDemoLogin = (_req: Request, res: Response): void => {
  const user = store.db.users[0];
  const token = createToken(user.id);
  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, data: { token, user: safeUser } });
};

export const getProfile = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const user = store.db.users.find((u) => u.id === userId)!;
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

  const { passwordHash: _, ...safeUser } = user;
  res.json({
    success: true,
    data: {
      ...safeUser,
      booksRead,
      pagesRead,
      userBooks,
      uploadedImages,
    },
  });
};

export const updateProfile = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const userId = req.userId!;
    const payload = UpdateProfileSchema.parse(req.body);
    const user = store.db.users.find((u) => u.id === userId)!;

    if (payload.name !== undefined) user.name = payload.name;
    if (payload.location !== undefined) user.location = payload.location;
    if (payload.bio !== undefined) user.bio = payload.bio;
    if (payload.readingChallengeGoal !== undefined) user.readingChallengeGoal = payload.readingChallengeGoal;
    if (payload.favoriteGenres !== undefined) user.favoriteGenres = payload.favoriteGenres;
    if (payload.profilePhoto !== undefined && payload.profilePhoto.trim()) user.profilePhoto = payload.profilePhoto;

    store.save();
    const { passwordHash: _, ...safeUser } = user;
    res.json({ success: true, data: safeUser });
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

export const getFriendsData = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const accepted = store.db.friendRequests.filter(
    (fr) => fr.status === 'ACCEPTED' && (fr.fromUserId === userId || fr.toUserId === userId)
  );
  const friendIds = accepted.map((fr) => (fr.fromUserId === userId ? fr.toUserId : fr.fromUserId));

  const friends = store.db.users
    .filter((u) => friendIds.includes(u.id))
    .map(({ passwordHash: _, ...u }) => u);

  const pendingRequests = store.db.friendRequests
    .filter((fr) => fr.toUserId === userId && fr.status === 'PENDING')
    .map((fr) => {
      const fromUser = store.db.users.find((u) => u.id === fr.fromUserId)!;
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

  const discover = store.db.users
    .filter((u) => u.id !== userId && !friendIds.includes(u.id))
    .map(({ passwordHash: _, ...u }) => u);

  res.json({ success: true, data: { friends, pendingRequests, discover } });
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

export const postRoomMessage = (req: AuthRequest, res: Response): void => {
  const userId = req.userId!;
  const roomId = Number(req.params.roomId);
  const { content } = req.body as { content: string };
  const room = store.db.rooms.find((r) => r.id === roomId);
  if (!room || !content?.trim()) {
    res.status(400).json({ success: false, error: 'Mensaje inválido' });
    return;
  }
  const user = store.db.users.find((u) => u.id === userId)!;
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
