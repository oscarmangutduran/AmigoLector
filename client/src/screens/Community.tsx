import { useEffect, useState } from 'react';
import type { CommunityData } from '../types';

export default function CommunityScreen() {
  const [data, setData] = useState<CommunityData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/community')
      .then(res => res.json())
      .then(json => {
        setData(json);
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

      <div className="p-4">
        <h2 className="text-3xl font-serif font-bold text-white mb-2">Comunidad</h2>
        <p className="text-[#888] mb-8 text-sm">Conecta con lectores afines y descubre nuevas historias.</p>

        {loading ? (
          <div className="text-center text-[#888] py-4">Cargando comunidad...</div>
        ) : data && (
          <div className="space-y-6">
            
            {/* Solicitudes Pendientes */}
            <section className="bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e0e0e0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="8.5" cy="7" r="4"></circle>
                    <line x1="20" y1="8" x2="20" y2="14"></line>
                    <line x1="23" y1="11" x2="17" y2="11"></line>
                  </svg>
                  <h3 className="font-serif font-bold text-lg text-white">Solicitudes Pendientes</h3>
                </div>
                <div className="bg-[#1a1a1a] text-[#d4af37] text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">2</div>
              </div>

              <div className="space-y-4">
                {data.requests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <img src={req.avatar} alt={req.name} className="w-12 h-12 rounded-full object-cover" />
                      <div>
                        <h4 className="font-medium text-[#e0e0e0] text-sm">{req.name}</h4>
                        <div className="flex items-center text-xs text-[#888] space-x-1">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                          </svg>
                          <span>{req.mutual}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button className="bg-[#d4af37] text-[#050505] px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[#b89528] transition-colors">Aceptar</button>
                      <button className="border border-[#1a1a1a] text-[#888] px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[#1a1a1a] transition-colors bg-[#0c0c0c]">Ignorar</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* En la biblioteca ahora */}
            <section className="bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a]">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-4 h-4 rounded-full border-2 border-[#8FA58F] flex items-center justify-center">
                   <div className="w-1.5 h-1.5 rounded-full bg-[#d4af37]"></div>
                </div>
                <h3 className="font-serif font-bold text-lg text-white">En la biblioteca ahora</h3>
              </div>

              <div className="space-y-3">
                {data.readingNow.map((user) => (
                  <div key={user.id} className="flex items-center justify-between border border-[#1a1a1a] rounded-xl p-3">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#d4af37] border-2 border-[#050505] rounded-full"></div>
                      </div>
                      <div>
                        <h4 className="font-medium text-[#e0e0e0] text-sm">{user.name}</h4>
                        <p className="text-xs text-[#888] italic">{user.action}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                       <div className="bg-[#050505] rounded flex items-center p-1.5 space-x-2 w-32 border border-[#1a1a1a]">
                         <div className="w-6 h-8 bg-[#111] rounded-sm"></div>
                         <div className="overflow-hidden">
                           <p className="text-[10px] font-bold text-[#d4af37] tracking-widest truncate w-20">{user.bookTitle}</p>
                           <p className="text-[9px] text-[#888] truncate w-20">{user.bookAuthor}</p>
                         </div>
                       </div>
                       <button className="text-[#e0e0e0]">
                         <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                           <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                         </svg>
                       </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Almas Gemelas */}
            <section className="bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a]">
              <div className="flex items-center space-x-2 mb-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e0e0e0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path>
                  <path d="M2 12h20"></path>
                </svg>
                <h3 className="font-serif font-bold text-lg text-white">Almas Gemelas</h3>
              </div>
              <p className="text-[#888] text-xs mb-4">Basado en tu biblioteca de Novela Histórica.</p>

              <div className="space-y-3">
                {data.soulmates.map((soul) => (
                  <div key={soul.id} className="border border-[#1a1a1a] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                       <div className="flex items-center space-x-3">
                          <img src={soul.avatar} alt={soul.name} className="w-12 h-12 rounded-full object-cover" />
                          <div>
                             <h4 className="font-medium text-[#e0e0e0] text-sm">{soul.name}</h4>
                             <div className="flex space-x-1 mt-1">
                               {soul.tags.map(tag => (
                                 <span key={tag} className="bg-[#1a1a1a] text-[#888] text-[9px] px-2 py-0.5 rounded-full font-medium">{tag}</span>
                               ))}
                             </div>
                          </div>
                       </div>
                    </div>
                    <p className="text-xs text-[#e0e0e0] italic mb-3">{soul.quote}</p>
                    <button className="w-full border border-[#d4af37] text-[#d4af37] py-2 rounded-lg text-sm font-medium hover:bg-[#1a1a1a] transition-colors">Seguir</button>
                  </div>
                ))}
              </div>
            </section>

          </div>
        )}
      </div>
    </div>
  );
}
