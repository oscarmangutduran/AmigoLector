const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fetchBookData(title) {
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(title)}&limit=1`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.docs && json.docs.length > 0) {
      return json.docs[0].number_of_pages_median || null;
    }
    return null;
  } catch (e) {
    console.error('Error', e);
    return null;
  }
}

async function main() {
  const books = await prisma.book.findMany();
  for (const book of books) {
    if (book.pages === 350 || book.pages === 0) {
      console.log(`Buscando páginas para: ${book.title}...`);
      const realPages = await fetchBookData(book.title);
      if (realPages) {
        await prisma.book.update({
          where: { id: book.id },
          data: { pages: realPages }
        });
        console.log(`-> Actualizado a ${realPages} páginas.`);
      } else {
        console.log(`-> No se encontró en Open Library.`);
      }
    }
  }
  console.log('Terminado.');
}

main().finally(() => prisma.$disconnect());
