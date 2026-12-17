export interface SeedUser {
  email: string;
  username: string;
  passwordPlain: string;
  name: string;
  lastName?: string;
  location?: string;
  bio?: string;
  profilePhoto?: string;
  readingChallengeGoal: number;
  favoriteGenres: string[];
}

export const INITIAL_SEED_USERS: SeedUser[] = [
  {
    email: 'lector@amigolector.com',
    username: 'clara_lectora',
    passwordPlain: '123456',
    name: 'Clara',
    lastName: 'Mendoza',
    location: 'Madrid, España',
    bio: 'Amante del realismo mágico, el café de especialidad y las ediciones de bolsillo.',
    profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 24,
    favoriteGenres: ['Realismo Mágico', 'Novela Histórica', 'Ensayo', 'Poesía'],
  },
  {
    email: 'elena@amigolector.com',
    username: 'elenalee',
    passwordPlain: '123456',
    name: 'Elena',
    lastName: 'García',
    location: 'Barcelona, España',
    bio: 'Explorando clásicos latinoamericanos y clubes de lectura.',
    profilePhoto: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 30,
    favoriteGenres: ['Clásicos', 'Ficción Contemporánea'],
  },
  {
    email: 'mateo@amigolector.com',
    username: 'mateo_libros',
    passwordPlain: '123456',
    name: 'Mateo',
    lastName: 'Vargas',
    location: 'Buenos Aires, Argentina',
    bio: 'Borges, Cortázar y ciencia ficción.',
    profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 20,
    favoriteGenres: ['Ciencia Ficción', 'Cuento'],
  },
  {
    email: 'sofia@amigolector.com',
    username: 'sofia_papel',
    passwordPlain: '123456',
    name: 'Sofía',
    lastName: 'Ríos',
    location: 'Ciudad de México',
    bio: 'Coleccionista de marcapáginas y lectora nocturna.',
    profilePhoto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 18,
    favoriteGenres: ['Misterio', 'Novela Negra'],
  },
  {
    email: 'lucia@amigolector.com',
    username: 'lucia_gomez',
    passwordPlain: '123456',
    name: 'Lucía',
    lastName: 'Gómez',
    location: 'Sevilla, España',
    bio: 'Leyendo clásicos del siglo XX.',
    profilePhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 22,
    favoriteGenres: ['Novela', 'Clásicos'],
  },
  {
    email: 'carlos@amigolector.com',
    username: 'carlos_mendoza',
    passwordPlain: '123456',
    name: 'Carlos',
    lastName: 'Mendoza',
    location: 'Bogotá, Colombia',
    bio: 'Apasionado por la ficción especulativa y los cuentos.',
    profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    readingChallengeGoal: 15,
    favoriteGenres: ['Ciencia Ficción', 'Cuento'],
  },
];
