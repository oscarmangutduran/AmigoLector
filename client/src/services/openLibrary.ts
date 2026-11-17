export interface OpenLibraryBookResult {
  key: string;
  title: string;
  author: string;
  subject: string;
  genre: string;
  pages: number;
  coverUrl: string;
}

const GENRE_RULES: Array<{ category: string; keywords: string[] }> = [
  {
    category: 'Realismo Mágico',
    keywords: ['magic realism', 'magical realism', 'realismo mágico', 'realismo magico', 'macondo'],
  },
  {
    category: 'Fantasía',
    keywords: [
      'fantasy',
      'magic',
      'wizards',
      'wizard',
      'witches',
      'witchcraft',
      'dragons',
      'hogwarts',
      'middle earth',
      'middle-earth',
      'elves',
      'mythology',
      'fantasía',
      'fantasia',
      'magia',
      'harry potter',
      'narnia',
      'tolkien',
    ],
  },
  {
    category: 'Ciencia Ficción',
    keywords: [
      'science fiction',
      'sci-fi',
      'dystopia',
      'dystopian',
      'totalitarianism',
      'cyberpunk',
      'space',
      'extraterrestrial',
      'time travel',
      'robots',
      'post-apocalyptic',
      'ciencia ficción',
      'ciencia ficcion',
      'distopía',
      'dune',
      '1984',
      'fahrenheit',
      'asimov',
    ],
  },
  {
    category: 'Misterio y Suspense',
    keywords: [
      'mystery',
      'detective',
      'crime',
      'thriller',
      'suspense',
      'murder',
      'investigation',
      'police',
      'noir',
      'espionage',
      'misterio',
      'policíaca',
      'policiaca',
      'suspenso',
      'sherlock',
    ],
  },
  {
    category: 'Terror y Gótico',
    keywords: [
      'horror',
      'ghost',
      'ghosts',
      'vampires',
      'monsters',
      'supernatural',
      'occult',
      'gothic',
      'terror',
      'dracula',
      'frankenstein',
      'stephen king',
      'lovecraft',
    ],
  },
  {
    category: 'Romance',
    keywords: [
      'romance',
      'love stories',
      'love',
      'marriage',
      'courtship',
      'romántica',
      'romantica',
      'amor',
      'pride and prejudice',
      'orgullo y prejuicio',
    ],
  },
  {
    category: 'Novela Histórica',
    keywords: [
      'historical fiction',
      'history',
      'world war',
      'civil war',
      'medieval',
      'ancient',
      'revolution',
      'novela histórica',
      'novela historica',
      'historia',
    ],
  },
  {
    category: 'Aventura',
    keywords: [
      'adventure',
      'adventurers',
      'pirates',
      'sea stories',
      'survival',
      'treasure',
      'voyages',
      'aventura',
      'aventuras',
    ],
  },
  {
    category: 'Poesía',
    keywords: ['poetry', 'poems', 'poetic', 'poesía', 'poesia', 'poemas', 'sonnets'],
  },
  {
    category: 'Cuentos y Relatos',
    keywords: ['short stories', 'tales', 'fables', 'folklore', 'cuentos', 'relatos', 'ficciones'],
  },
  {
    category: 'Biografía y Memorias',
    keywords: ['biography', 'autobiography', 'memoir', 'diaries', 'biografía', 'biografia', 'memorias'],
  },
  {
    category: 'Filosofía y Ensayo',
    keywords: ['philosophy', 'ethics', 'essays', 'politics', 'sociology', 'filosofía', 'filosofia', 'ensayo'],
  },
  {
    category: 'Psicología y Desarrollo',
    keywords: ['psychology', 'self-help', 'mental health', 'psicología', 'psicologia', 'autoayuda'],
  },
  {
    category: 'Teatro y Drama',
    keywords: ['drama', 'theater', 'theatre', 'plays', 'tragedy', 'teatro', 'shakespeare'],
  },
  {
    category: 'Juvenil',
    keywords: ['young adult', 'juvenile', 'children', 'schools', 'coming of age', 'juvenil', 'infantil'],
  },
  {
    category: 'Clásicos',
    keywords: ['classics', 'classic literature', 'clásicos', 'clasicos', 'quijote', 'odyssey'],
  },
];

export function categorizeGenreFromSubjects(rawSubjects: unknown, title = '', author = ''): string {
  const subjects: string[] = Array.isArray(rawSubjects)
    ? rawSubjects.map((s) => String(s).toLowerCase())
    : [];

  const haystack = [...subjects, title.toLowerCase(), author.toLowerCase()].join(' | ');

  const matchedCategories: string[] = [];
  for (const rule of GENRE_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      matchedCategories.push(rule.category);
      if (matchedCategories.length === 2) break;
    }
  }

  if (matchedCategories.length > 0) {
    return matchedCategories.join(' / ');
  }

  return 'Novela / Ficción';
}

function detectQueryLanguage(query: string): 'en' | 'es' {
  const q = query.trim().toLowerCase();
  const englishPattern =
    /\b(the|and|of|with|from|into|without|between|through|under|sorcerer|philosopher|chamber|prisoner|goblet|deathly|hallows|lord|rings|fellowship|towers|king|hobbit|game|thrones|hunger|games|pride|prejudice|catcher|mockingbird|gatsby|brave|world)\b/i;
  if (englishPattern.test(q)) {
    return 'en';
  }
  return 'es';
}

// Mapa de traducciones conocidas para obras universales cuando se busca en español
const SPANISH_TITLE_MAP: Array<{ match: RegExp; esTitle: string }> = [
  { match: /philosopher'?s stone|sorcerer'?s stone/i, esTitle: 'Harry Potter y la piedra filosofal' },
  { match: /chamber of secrets/i, esTitle: 'Harry Potter y la cámara secreta' },
  { match: /prisoner of azkaban/i, esTitle: 'Harry Potter y el prisionero de Azkaban' },
  { match: /goblet of fire/i, esTitle: 'Harry Potter y el cáliz de fuego' },
  { match: /order of the phoenix/i, esTitle: 'Harry Potter y la Orden del Fénix' },
  { match: /half-blood prince/i, esTitle: 'Harry Potter y el misterio del príncipe' },
  { match: /deathly hallows/i, esTitle: 'Harry Potter y las Reliquias de la Muerte' },
  { match: /cursed child/i, esTitle: 'Harry Potter y el legado maldito' },
  { match: /fellowship of the ring/i, esTitle: 'El Señor de los Anillos: La Comunidad del Anillo' },
  { match: /two towers/i, esTitle: 'El Señor de los Anillos: Las dos torres' },
  { match: /return of the king/i, esTitle: 'El Señor de los Anillos: El retorno del Rey' },
  { match: /^the lord of the rings$/i, esTitle: 'El Señor de los Anillos' },
  { match: /^the hobbit$/i, esTitle: 'El Hobbit' },
  { match: /one hundred years of solitude/i, esTitle: 'Cien años de soledad' },
  { match: /love in the time of cholera/i, esTitle: 'El amor en los tiempos del cólera' },
  { match: /shadow of the wind/i, esTitle: 'La sombra del viento' },
  { match: /pride and prejudice/i, esTitle: 'Orgullo y prejuicio' },
  { match: /to kill a mockingbird/i, esTitle: 'Matar a un ruiseñor' },
  { match: /the great gatsby/i, esTitle: 'El gran Gatsby' },
  { match: /the little prince/i, esTitle: 'El principito' },
  { match: /the catcher in the rye/i, esTitle: 'El guardián entre el centeno' },
  { match: /brave new world/i, esTitle: 'Un mundo feliz' },
  { match: /the hunger games/i, esTitle: 'Los juegos del hambre' },
  { match: /a game of thrones/i, esTitle: 'Juego de tronos' },
];

function localizeTitle(rawTitle: string, targetLang: 'es' | 'en', editionTitle?: string): string {
  if (targetLang === 'en') {
    return rawTitle;
  }
  for (const item of SPANISH_TITLE_MAP) {
    if (item.match.test(rawTitle)) {
      return item.esTitle;
    }
  }
  if (editionTitle && editionTitle.trim().length > 0) {
    return editionTitle.trim();
  }
  return rawTitle;
}

const FALLBACK_CATALOG_ES: OpenLibraryBookResult[] = [
  {
    key: '/works/OL82563W',
    title: 'Harry Potter y la piedra filosofal',
    author: 'J. K. Rowling',
    subject: 'Fantasía / Juvenil',
    genre: 'Fantasía / Juvenil',
    pages: 309,
    coverUrl: 'https://covers.openlibrary.org/b/id/10521270-M.jpg',
  },
  {
    key: '/works/OL82565W',
    title: 'Harry Potter y la cámara secreta',
    author: 'J. K. Rowling',
    subject: 'Fantasía / Aventura',
    genre: 'Fantasía / Aventura',
    pages: 341,
    coverUrl: 'https://covers.openlibrary.org/b/id/10522913-M.jpg',
  },
  {
    key: '/works/OL82566W',
    title: 'Harry Potter y el prisionero de Azkaban',
    author: 'J. K. Rowling',
    subject: 'Fantasía / Juvenil',
    genre: 'Fantasía / Juvenil',
    pages: 435,
    coverUrl: 'https://covers.openlibrary.org/b/id/10523462-M.jpg',
  },
  {
    key: '/works/OL82567W',
    title: 'Harry Potter y el cáliz de fuego',
    author: 'J. K. Rowling',
    subject: 'Fantasía / Aventura',
    genre: 'Fantasía / Aventura',
    pages: 636,
    coverUrl: 'https://covers.openlibrary.org/b/id/10523466-M.jpg',
  },
  {
    key: '/works/OL1117788W',
    title: 'Cien años de soledad',
    author: 'Gabriel García Márquez',
    subject: 'Realismo Mágico',
    genre: 'Realismo Mágico',
    pages: 471,
    coverUrl: 'https://covers.openlibrary.org/b/id/8231990-M.jpg',
  },
  {
    key: '/works/OL1168007W',
    title: '1984',
    author: 'George Orwell',
    subject: 'Ciencia Ficción',
    genre: 'Ciencia Ficción',
    pages: 328,
    coverUrl: 'https://covers.openlibrary.org/b/id/7222246-M.jpg',
  },
  {
    key: '/works/OL27448W',
    title: 'El Señor de los Anillos',
    author: 'J. R. R. Tolkien',
    subject: 'Fantasía / Aventura',
    genre: 'Fantasía / Aventura',
    pages: 576,
    coverUrl: 'https://covers.openlibrary.org/b/id/8406786-M.jpg',
  },
];

export async function searchOpenLibrary(query: string, limit = 8): Promise<OpenLibraryBookResult[]> {
  const q = query.trim();
  const targetLang = detectQueryLanguage(q);

  const localMatches = q
    ? FALLBACK_CATALOG_ES.filter(
        (b) =>
          b.title.toLowerCase().includes(q.toLowerCase()) ||
          b.author.toLowerCase().includes(q.toLowerCase()) ||
          b.genre.toLowerCase().includes(q.toLowerCase())
      )
    : FALLBACK_CATALOG_ES;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const searchTerm = q || 'literatura hispanoamericana';
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
      searchTerm
    )}&lang=${targetLang}&fields=key,title,author_name,subject,subject_facet,number_of_pages_median,cover_i,editions,editions.title,editions.cover_i&limit=${limit}`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const docs = Array.isArray(data.docs) ? data.docs : [];
      if (docs.length > 0) {
        return docs.map((doc: any, idx: number) => {
          const rawWorkTitle = String(doc.title || 'Sin título');
          const editionDoc =
            doc.editions && Array.isArray(doc.editions.docs) && doc.editions.docs.length > 0
              ? doc.editions.docs[0]
              : null;
          const editionTitle = editionDoc?.title ? String(editionDoc.title) : undefined;
          const finalTitle = localizeTitle(rawWorkTitle, targetLang, editionTitle);

          const author =
            Array.isArray(doc.author_name) && doc.author_name.length > 0
              ? String(doc.author_name[0])
              : 'Autor desconocido';
          const combinedSubjects = [
            ...(Array.isArray(doc.subject) ? doc.subject : []),
            ...(Array.isArray(doc.subject_facet) ? doc.subject_facet : []),
          ];
          const categorized = categorizeGenreFromSubjects(combinedSubjects, finalTitle, author);
          const coverId = editionDoc?.cover_i || doc.cover_i;

          return {
            key: String(doc.key || `ol-${idx}-${Date.now()}`),
            title: finalTitle,
            author,
            subject: categorized,
            genre: categorized,
            pages:
              typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
                ? doc.number_of_pages_median
                : 320,
            coverUrl: coverId
              ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`
              : 'https://covers.openlibrary.org/b/id/8231990-M.jpg',
          };
        });
      }
    }
  } catch {
    // Fallback
  }

  if (localMatches.length > 0) {
    return localMatches.slice(0, limit);
  }

  const fallbackGenre = categorizeGenreFromSubjects([], q, '');
  return [
    {
      key: `ol-custom-${Date.now()}`,
      title: q.charAt(0).toUpperCase() + q.slice(1),
      author: 'Autor Open Library',
      subject: fallbackGenre,
      genre: fallbackGenre,
      pages: 320,
      coverUrl: 'https://covers.openlibrary.org/b/id/10521270-M.jpg',
    },
  ];
}
