import { useEffect, useState } from 'react';
import type { Book } from '../types';

export default function LibraryScreen() {
  const [library, setLibrary] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/library')
      .then(res => res.json())
      .then(data => {
        setLibrary(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-[#050505] min-h-screen pb-24">
      {/* Top Bar */}
      <div className="sticky top-0 bg-[#050505] border-b border-[#1a1a1a] z-40 px-4 py-3 flex justify-between items-center">
        <h1 className="text-xl font-serif font-bold text-white">Amigo Lector</h1>
        <button className="text-[#e0e0e0]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
             <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
             <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
        </button>
      </div>

      <div className="p-4 space-y-8">
        
        {/* Continuar leyendo */}
        <section>
          <h2 className="text-2xl font-serif font-bold text-white mb-4">Continuar leyendo</h2>
          <div className="bg-[#0c0c0c] rounded-2xl p-5 shadow-sm border border-[#1a1a1a] flex flex-col items-center">
            
            <img 
              src="https://images.unsplash.com/photo-1541963463532-d68292c34b19?q=80&w=200&auto=format&fit=crop" 
              alt="Dune" 
              className="w-40 h-56 object-cover rounded shadow-md border border-[#1a1a1a] mb-4" 
            />
            
            <div className="w-full text-left">
              <p className="text-[10px] tracking-[0.3em] font-bold text-[#d4af37] uppercase mb-1">Ciencia Ficción</p>
              <h3 className="text-xl font-serif font-bold text-white">Dune</h3>
              <p className="text-sm text-[#888] mb-4">Frank Herbert</p>
              
              <div className="w-full">
                <div className="flex justify-between text-xs font-medium text-[#e0e0e0] mb-1.5">
                  <span>75% Completado</span>
                  <span className="text-[#888]">~2h 15m restantes</span>
                </div>
                <div className="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                  <div className="h-full bg-[#d4af37] rounded-full" style={{ width: '75%' }}></div>
                </div>
              </div>
            </div>
            
          </div>
        </section>

        {/* Filters */}
        <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
          <button className="whitespace-nowrap px-4 py-1.5 rounded-full bg-[#1a1a1a] text-[#e0e0e0] font-medium text-sm">Todos</button>
          <button className="whitespace-nowrap px-4 py-1.5 rounded-full border border-[#1a1a1a] text-[#888] font-medium text-sm bg-[#0c0c0c]">Fantasía</button>
          <button className="whitespace-nowrap px-4 py-1.5 rounded-full border border-[#1a1a1a] text-[#888] font-medium text-sm bg-[#0c0c0c]">Ciencia Ficción</button>
          <button className="whitespace-nowrap px-4 py-1.5 rounded-full border border-[#1a1a1a] text-[#888] font-medium text-sm bg-[#0c0c0c]">Histórica</button>
        </div>

        {/* Mi Colección */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-serif font-bold text-white">Mi Colección</h2>
            <button className="text-[#e0e0e0]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="21" y1="10" x2="3" y2="10"/>
                <line x1="21" y1="6" x2="3" y2="6"/>
                <line x1="21" y1="14" x2="3" y2="14"/>
                <line x1="21" y1="18" x2="3" y2="18"/>
              </svg>
            </button>
          </div>

          {loading ? (
            <div className="text-center text-[#888] py-4">Cargando colección...</div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {library.map((book) => (
                <div key={book.id} className="flex flex-col">
                  <div className="relative aspect-[2/3] rounded shadow-sm border border-[#1a1a1a] overflow-hidden mb-2 bg-[#0a0a0a]">
                    <img src={book.cover} alt={book.title} className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
