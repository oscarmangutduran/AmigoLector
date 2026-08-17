import { useEffect, useState } from 'react';
import type { Room } from '../types';

export default function RoomsScreen() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/rooms')
      .then(res => res.json())
      .then(data => {
        setRooms(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-[#050505] min-h-screen pb-24">
      {/* Top Bar */}
      <div className="sticky top-0 bg-[#050505] border-b border-[#1a1a1a] z-40 px-4 py-3 flex justify-between items-center">
        <button className="text-[#e0e0e0]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <h1 className="text-xl font-serif font-bold text-white">Amigo Lector</h1>
        <div className="w-8 h-8 rounded-full bg-[#111] overflow-hidden">
           <img src="https://i.pravatar.cc/150?u=elenatorres" alt="Profile" className="w-full h-full object-cover" />
        </div>
      </div>

      <div className="p-4">
        <h2 className="text-3xl font-serif font-bold text-white mb-2">Salas de Lectura</h2>
        <p className="text-[#888] mb-6 text-sm">Descubre y únete a conversaciones activas sobre tus libros favoritos. Un espacio para lectores apasionados.</p>

        {loading ? (
          <div className="text-center text-[#888] py-4">Cargando salas...</div>
        ) : (
          <div className="space-y-6">
            
            {/* Featured Room */}
            {rooms.length > 0 && (
              <div className="bg-[#0c0c0c] rounded-2xl overflow-hidden shadow-sm border border-[#1a1a1a]">
                <div className="relative h-64 bg-[#0a0a0a]">
                  <img src={rooms[0].cover} alt={rooms[0].title} className="absolute inset-0 w-full h-full object-cover opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div className="absolute bottom-3 left-3 bg-[#0c0c0c]/90 backdrop-blur text-[10px] font-bold text-[#d4af37] tracking-widest px-2 py-1 rounded">
                    LEYENDO AHORA
                  </div>
                </div>
                
                <div className="p-4">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="bg-[#1a1a1a] text-[#888] text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider">{rooms[0].category}</span>
                    <div className="flex items-center text-[#e0e0e0] text-xs font-medium space-x-1">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                      </svg>
                      <span>{rooms[0].activeMembers} Activos</span>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-serif font-bold text-white mb-2 leading-tight">{rooms[0].title}</h3>
                  <p className="text-[#888] text-sm mb-4 leading-relaxed line-clamp-2">{rooms[0].description}</p>
                  
                  <div className="flex items-center justify-between">
                    <button className="bg-[#d4af37] text-[#050505] px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#b89528] transition-colors flex items-center space-x-2">
                      <span>Unirse a la Sala</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                    </button>
                    
                    <div className="flex -space-x-2">
                      {rooms[0].avatars?.map((avatar, idx) => (
                        <img key={idx} src={avatar} alt="Member" className="w-8 h-8 rounded-full border-2 border-[#050505] object-cover" />
                      ))}
                      <div className="w-8 h-8 rounded-full border-2 border-[#050505] bg-[#1a1a1a] flex items-center justify-center text-[10px] font-bold text-[#888]">+5</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Other Rooms */}
            {rooms.slice(1).map((room) => (
              <div key={room.id} className="bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a]">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-serif font-bold text-white">{room.title}</h3>
                  <button className="text-[#888]">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                  </button>
                </div>
                
                <div className="flex space-x-3 mb-4">
                  <img src={room.cover} alt="Cover" className="w-12 h-16 object-cover rounded shadow-sm" />
                  <div>
                    <h4 className="font-bold text-[#e0e0e0] text-sm">{room.bookTitle}</h4>
                    <p className="text-[#888] text-xs">{room.bookAuthor}</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between border-t border-[#1a1a1a] pt-3">
                  <div className="flex items-center space-x-1.5 text-xs text-[#888]">
                    <div className="w-1.5 h-1.5 rounded-full border border-[#d4af37]"></div>
                    <span>{room.online} en línea</span>
                  </div>
                  <button className="text-[#e0e0e0] font-bold text-sm">Entrar</button>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>
    </div>
  );
}
