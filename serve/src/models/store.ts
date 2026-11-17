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
    books: [],
    userBooks: [],
    friendRequests: [],
    rooms: [],
    directMessages: [],
    activities: [],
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
