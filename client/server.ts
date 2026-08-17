import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // --- MOCK DATA ---
  const feed = [
    {
      id: "1",
      user: { name: "Carlos Mendoza", avatar: "https://i.pravatar.cc/150?u=carlos" },
      action: "terminó de leer",
      time: "hace 2 horas",
      book: {
        title: "Cien años de soledad",
        author: "Gabriel García Márquez",
        cover: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=200&auto=format&fit=crop", // placeholder
      },
      content: "\"Una obra maestra absoluta. El realismo mágico te envuelve desde la primera página y te transporta a Macondo. Hacía tiempo que un libro no me atrapaba de esta manera. Imprescindible para cualquier amante de la literatura.\"",
      rating: 5,
      likes: 24,
      comments: 5,
    },
    {
      id: "2",
      user: { name: "Elena Rojas", avatar: "https://i.pravatar.cc/150?u=elena" },
      action: "subió una actualización",
      time: "hace 5 horas",
      content: "Encontré el rincón perfecto para perderme en la poesía de Pizarnik esta tarde. La luz entra justo donde debe. ✨",
      image: "https://images.unsplash.com/photo-1499915830953-e5c830e20dff?q=80&w=600&auto=format&fit=crop",
      likes: 112,
      comments: 18,
    }
  ];

  const library = [
    { id: "1", title: "1984", author: "George Orwell", cover: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=300&auto=format&fit=crop" },
    { id: "2", title: "Neuromancer", author: "William Gibson", cover: "https://images.unsplash.com/photo-1618641986557-1de223cb2f4f?q=80&w=300&auto=format&fit=crop" },
    { id: "3", title: "The Hobbit", author: "J.R.R. Tolkien", cover: "https://images.unsplash.com/photo-1621360841013-c7683cfa97cd?q=80&w=300&auto=format&fit=crop" },
    { id: "4", title: "Sapiens", author: "Yuval Noah Harari", cover: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?q=80&w=300&auto=format&fit=crop" },
    { id: "5", title: "Meditations", author: "Marcus Aurelius", cover: "https://images.unsplash.com/photo-1555529733-0e670560f4e1?q=80&w=300&auto=format&fit=crop" },
    { id: "6", title: "The Old Man and the Sea", author: "Ernest Hemingway", cover: "https://images.unsplash.com/photo-1507725963969-dd00392f2541?q=80&w=300&auto=format&fit=crop" },
  ];

  const community = {
    requests: [
      { id: "1", name: "Elena R.", mutual: "12 amigos en común", avatar: "https://i.pravatar.cc/150?u=elena_r" },
      { id: "2", name: "Mateo V.", mutual: "Lee Sci-Fi", avatar: "https://i.pravatar.cc/150?u=mateo_v" }
    ],
    readingNow: [
      { id: "1", name: "Carlos M.", action: "Leyendo pág. 142", bookTitle: "Dune", bookAuthor: "Frank Herbert", avatar: "https://i.pravatar.cc/150?u=carlos" },
      { id: "2", name: "Lucia G.", action: "Terminando capítulo 4", bookTitle: "Cien años de...", bookAuthor: "G. García Má...", avatar: "https://i.pravatar.cc/150?u=lucia" },
      { id: "3", name: "Andrea S.", action: "Re-leyendo", bookTitle: "El Aleph", bookAuthor: "Jorge Luis Bo...", avatar: "https://i.pravatar.cc/150?u=andrea" }
    ],
    soulmates: [
      { id: "1", name: "Valeria T.", tags: ["Histórica", "Fantasía"], quote: "\"Amante de los clásicos rusos.\"", avatar: "https://i.pravatar.cc/150?u=valeria" },
      { id: "2", name: "Diego F.", tags: ["Ensayo", "Filosofía"], quote: "\"Buscando entender el mundo un libro a la vez.\"", avatar: "https://i.pravatar.cc/150?u=diego" }
    ]
  };

  const rooms = [
    {
      id: "1",
      title: "Club de Clásicos Latinoamericanos",
      category: "FICCIÓN HISTÓRICA",
      activeMembers: 124,
      description: "Estamos discutiendo los capítulos finales de 'Cien Años de Soledad'. Únete para explorar el realismo mágic...",
      cover: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?q=80&w=400&auto=format&fit=crop",
      avatars: ["https://i.pravatar.cc/150?u=1", "https://i.pravatar.cc/150?u=2", "https://i.pravatar.cc/150?u=3"]
    },
    {
      id: "2",
      title: "Fantasía Épica",
      bookTitle: "El Camino de los Reyes",
      bookAuthor: "Brandon Sanderson",
      online: 42,
      cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=200&auto=format&fit=crop"
    },
    {
      id: "3",
      title: "Café Literario Contemporáneo",
      bookTitle: "Gente Normal",
      bookAuthor: "Sally Rooney",
      online: 89,
      cover: "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=200&auto=format&fit=crop"
    },
    {
      id: "4",
      title: "Thriller y Misterio",
      bookTitle: "La Chica del Tren",
      bookAuthor: "Paula Hawkins",
      online: 15,
      cover: "https://images.unsplash.com/photo-1509022631557-0105dc342b58?q=80&w=200&auto=format&fit=crop"
    }
  ];

  const messages = [
    { id: "1", name: "Elena Silva", time: "10:42 AM", preview: "¡Me encantó ese capítulo! No ...", avatar: "https://i.pravatar.cc/150?u=elena", unread: true },
    { id: "2", name: "Club: Realismo Má...", time: "Ayer", preview: "Carlos: ¿Alguien ya empezó la ...", avatar: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?q=80&w=100&auto=format&fit=crop", isGroup: true },
    { id: "3", name: "Mateo Ruiz", time: "Lun", preview: "Sí, te presto mi copia la próxim...", avatar: "https://i.pravatar.cc/150?u=mateo" },
    { id: "4", name: "Diego Fernández", time: "12/05", preview: "Ese autor tiene una forma de e...", avatar: "https://i.pravatar.cc/150?u=diego" },
    { id: "5", name: "Sofía Morales", time: "08/05", preview: "¡Excelente recomendación! A...", avatar: "https://i.pravatar.cc/150?u=sofia" },
  ];

  const profile = {
    name: "Elena Torres",
    handle: "@elenareads",
    bio: "\"Perdida entre páginas y tazas de té. Buscando la próxima gran historia.\"",
    avatar: "https://i.pravatar.cc/300?u=elenatorres",
    stats: { books: 42, pages: "12k" },
    challenge: { current: 42, target: 50 },
    genres: ["Ficción Histórica", "Fantasía", "Misterio", "Poesía", "Clásicos"],
    bookshelf: [
      "https://images.unsplash.com/photo-1614113489855-66422ad300a4?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1587848413988-8cd4e46002f5?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1544822688-c5f41d2c1971?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1532012197267-da84d127e765?q=80&w=300&auto=format&fit=crop"
    ]
  };

  // --- API ENDPOINTS ---
  app.get("/api/feed", (req, res) => res.json(feed));
  app.get("/api/library", (req, res) => res.json(library));
  app.get("/api/community", (req, res) => res.json(community));
  app.get("/api/rooms", (req, res) => res.json(rooms));
  app.get("/api/messages", (req, res) => res.json(messages));
  app.get("/api/profile", (req, res) => res.json(profile));

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
