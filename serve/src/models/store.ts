import fs from 'fs';
import path from 'path';
import {
  User,
  Book,
  UserBook,
  FriendRequest,
  ReadingRoom,
  DirectMessage,
  ActivityPost,
} from '../types/models';

export interface DatabaseSchema {
  users: User[];
  books: Book[];
  userBooks: UserBook[];
  friendRequests: FriendRequest[];
  rooms: ReadingRoom[];
  directMessages: DirectMessage[];
  activities: ActivityPost[];
}

const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const INITIAL_BOOKS: Book[] = [
  {
    id: 1,
    title: 'Cien años de soledad',
    author: 'Gabriel García Márquez',
    genre: 'Realismo Mágico',
    coverUrl: 'https://covers.openlibrary.org/b/id/8231990-M.jpg',
    pages: 471,
    description: 'La historia de la familia Buendía en el mítico pueblo de Macondo.',
  },
  {
    id: 2,
    title: 'Pedro Páramo',
    author: 'Juan Rulfo',
    genre: 'Ficción / Realismo Mágico',
    coverUrl: 'https://covers.openlibrary.org/b/id/8259443-M.jpg',
    pages: 128,
    description: 'El viaje de Juan Preciado a Comala en busca de su padre.',
  },
  {
    id: 3,
    title: 'La sombra del viento',
    author: 'Carlos Ruiz Zafón',
    genre: 'Misterio / Novela Histórica',
    coverUrl: 'https://covers.openlibrary.org/b/id/8235116-M.jpg',
    pages: 576,
    description: 'Un misterio literario en la Barcelona de posguerra y el Cementerio de los Libros Olvidados.',
  },
  {
    id: 4,
    title: 'Ficciones',
    author: 'Jorge Luis Borges',
    genre: 'Cuento Filosófico / Fantasía',
    coverUrl: 'https://covers.openlibrary.org/b/id/8314515-M.jpg',
    pages: 224,
    description: 'Cuentos sobre laberintos, espejos y bibliotecas infinitas.',
  },
  {
    id: 5,
    title: 'Rayuela',
    author: 'Julio Cortázar',
    genre: 'Novela Experimental',
    coverUrl: 'https://covers.openlibrary.org/b/id/8231856-M.jpg',
    pages: 600,
    description: 'Una contranovela imprescindible de la literatura hispanoamericana.',
  },
];

const INITIAL_USERS: User[] = [
  {
    id: 1,
    email: 'lector@amigolector.com',
    username: 'clara_lectora',
    passwordHash: '123456',
    name: 'Clara',
    lastName: 'Mendoza',
    location: 'Madrid, España',
    bio: 'Amante del realismo mágico, el café de especialidad y las ediciones de bolsillo.',
    profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 24,
    favoriteGenres: ['Realismo Mágico', 'Novela Histórica', 'Ensayo', 'Poesía'],
  },
  {
    id: 2,
    email: 'elena@amigolector.com',
    username: 'elenalee',
    passwordHash: '123456',
    name: 'Elena',
    lastName: 'García',
    location: 'Barcelona, España',
    bio: 'Explorando clásicos latinoamericanos y clubes de lectura.',
    profilePhoto: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 30,
    favoriteGenres: ['Clásicos', 'Ficción Contemporánea'],
  },
  {
    id: 3,
    email: 'mateo@amigolector.com',
    username: 'mateo_libros',
    passwordHash: '123456',
    name: 'Mateo',
    lastName: 'Vargas',
    location: 'Buenos Aires, Argentina',
    bio: 'Borges, Cortázar y ciencia ficción.',
    profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 20,
    favoriteGenres: ['Ciencia Ficción', 'Cuento'],
  },
  {
    id: 4,
    email: 'sofia@amigolector.com',
    username: 'sofia_papel',
    passwordHash: '123456',
    name: 'Sofía',
    lastName: 'Ríos',
    location: 'Ciudad de México',
    bio: 'Coleccionista de marcapáginas y lectora nocturna.',
    profilePhoto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 18,
    favoriteGenres: ['Misterio', 'Novela Negra'],
  },
  {
    id: 5,
    email: 'lucia@amigolector.com',
    username: 'lucia_gomez',
    passwordHash: '123456',
    name: 'Lucía',
    lastName: 'Gómez',
    location: 'Sevilla, España',
    bio: 'Leyendo clásicos del siglo XX.',
    profilePhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 22,
    favoriteGenres: ['Novela', 'Clásicos'],
  },
  {
    id: 6,
    email: 'carlos@amigolector.com',
    username: 'carlos_mendoza',
    passwordHash: '123456',
    name: 'Carlos',
    lastName: 'Mendoza',
    location: 'Bogotá, Colombia',
    bio: 'Apasionado por la ficción especulativa y los cuentos.',
    profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 15,
    favoriteGenres: ['Ciencia Ficción', 'Cuento'],
  },
];

function createDefaultDb(): DatabaseSchema {
  return {
    users: INITIAL_USERS,
    books: INITIAL_BOOKS,
    userBooks: [
      {
        id: 1,
        userId: 1,
        bookId: 1,
        status: 'READING',
        progress: 65,
        rating: 5,
        book: INITIAL_BOOKS[0],
      },
      {
        id: 2,
        userId: 1,
        bookId: 2,
        status: 'COMPLETED',
        progress: 100,
        rating: 5,
        book: INITIAL_BOOKS[1],
      },
      {
        id: 3,
        userId: 1,
        bookId: 3,
        status: 'COMPLETED',
        progress: 100,
        rating: 4.5,
        book: INITIAL_BOOKS[2],
      },
      {
        id: 4,
        userId: 1,
        bookId: 4,
        status: 'WANT_TO_READ',
        progress: 0,
        rating: 0,
        book: INITIAL_BOOKS[3],
      },
      {
        id: 5,
        userId: 1,
        bookId: 5,
        status: 'ABANDONED',
        progress: 34,
        rating: 0,
        book: INITIAL_BOOKS[4],
      },
    ],
    friendRequests: [
      {
        id: 1,
        fromUserId: 2,
        toUserId: 1,
        status: 'ACCEPTED',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
      {
        id: 2,
        fromUserId: 3,
        toUserId: 1,
        status: 'ACCEPTED',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
      {
        id: 3,
        fromUserId: 4,
        toUserId: 1,
        status: 'PENDING',
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
    ],
    rooms: [
      {
        id: 1,
        name: 'Club: Pedro Páramo',
        description: 'Debate capítulo a capítulo sobre la atmósfera de Comala y sus murmullos.',
        isPrivate: false,
        chapterProgress: 'Lectura en curso • Fragmento 18',
        book: INITIAL_BOOKS[1],
        creatorId: 2,
        memberIds: [1, 2, 3],
        messages: [
          {
            id: 1,
            roomId: 1,
            userId: 2,
            userName: 'Elena García',
            userAvatar: INITIAL_USERS[1].profilePhoto!,
            content: '¿Qué les pareció el cambio de voces narrativas a mitad de la novela?',
            createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          },
          {
            id: 2,
            roomId: 1,
            userId: 3,
            userName: 'Mateo Vargas',
            userAvatar: INITIAL_USERS[2].profilePhoto!,
            content: 'Es magistral cómo Comala parece estar fuera del tiempo.',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          },
        ],
      },
      {
        id: 2,
        name: 'Tertulia Macondo',
        description: 'Lectura compartida de Cien años de soledad con notas semanales.',
        isPrivate: true,
        chapterProgress: 'Capítulo 6 • En vivo',
        book: INITIAL_BOOKS[0],
        creatorId: 1,
        memberIds: [1, 2],
        messages: [
          {
            id: 3,
            roomId: 2,
            userId: 1,
            userName: 'Clara Mendoza',
            userAvatar: INITIAL_USERS[0].profilePhoto!,
            content: '¡Bienvenidos a la sala privada! Esta semana comentamos los capítulos 5 y 6.',
            createdAt: new Date(Date.now() - 7200000).toISOString(),
          },
        ],
      },
    ],
    directMessages: [
      {
        id: 1,
        senderId: 2,
        receiverId: 1,
        content: '¡Hola Clara! ¿Ya empezaste el nuevo capítulo de Pedro Páramo?',
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
      {
        id: 2,
        senderId: 1,
        receiverId: 2,
        content: '¡Sí! Te invito a comentarlo en nuestra sala de lectura.',
        roomInvite: {
          roomId: 1,
          roomName: 'Club: Pedro Páramo',
          bookTitle: 'Pedro Páramo',
          coverUrl: INITIAL_BOOKS[1].coverUrl,
        },
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
    ],
    activities: [
      {
        id: 1,
        userId: 2,
        type: 'USER_POST',
        content: 'Tarde de lectura y café repasando mis pasajes subrayados favoritos. #LecturaActual',
        imageUrl: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80',
        likes: 18,
        createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
      },
      {
        id: 2,
        userId: 3,
        type: 'ROOM_JOINED',
        content: 'Me acabo de unir al debate de esta semana. ¡Nos vemos en el comentario del fragmento 18!',
        room: {
          id: 1,
          name: 'Club: Pedro Páramo',
          chapterProgress: 'Lectura en curso • Fragmento 18',
          isPrivate: false,
          memberCount: 12,
          book: INITIAL_BOOKS[1],
        },
        likes: 11,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
      {
        id: 3,
        userId: 2,
        type: 'BOOK_COMPLETED',
        content: 'Una obra maestra inolvidable. El final de la estirpe Buendía me dejó sin palabras.',
        book: INITIAL_BOOKS[0],
        rating: 5,
        likes: 24,
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
      {
        id: 4,
        userId: 3,
        type: 'BOOK_READING',
        content: 'Atrapado por completo en la Barcelona gótica y el Cementerio de los Libros Olvidados.',
        book: INITIAL_BOOKS[2],
        progress: 68,
        likes: 15,
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      },
      {
        id: 5,
        userId: 2,
        type: 'BOOK_FAVORITE',
        content: 'Lo he añadido a mis libros favoritos de cabecera. Los laberintos de Borges son inagotables.',
        book: INITIAL_BOOKS[3],
        rating: 5,
        likes: 19,
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
      },
      {
        id: 6,
        userId: 1,
        type: 'USER_POST',
        content: 'Rincón de lectura de fin de semana.',
        imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
        likes: 9,
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
      {
        id: 7,
        userId: 1,
        type: 'USER_POST',
        content: 'Nuevas ediciones en mi estantería.',
        imageUrl: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
        likes: 7,
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      },
    ],
  };
}

class Store {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw) as DatabaseSchema;
      }
    } catch (e) {
      console.error('Error loading db.json, using default seed:', e);
    }
    const seeded = createDefaultDb();
    this.save(seeded);
    return seeded;
  }

  public save(data: DatabaseSchema = this.data): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving db.json:', e);
    }
  }

  public get db(): DatabaseSchema {
    return this.data;
  }
}

export const store = new Store();
