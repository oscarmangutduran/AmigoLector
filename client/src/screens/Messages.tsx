import { useEffect, useState } from 'react';
import type { Message } from '../types';

export default function MessagesScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/messages')
      .then(res => res.json())
      .then(data => {
        setMessages(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-[#050505] min-h-screen pb-24">
      {/* Top Bar */}
      <div className="sticky top-0 bg-[#050505] z-40 px-4 py-3 flex justify-between items-center">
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
        <h2 className="text-4xl font-serif font-bold text-white mb-2">Mensajes</h2>
        <p className="text-[#888] mb-6 text-sm">Tus conversaciones y clubes de lectura.</p>

        {/* Search */}
        <div className="bg-[#050505] border border-[#1a1a1a] rounded-xl flex items-center px-4 py-3 mb-6 focus-within:ring-2 focus-within:ring-[#d4af37]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input 
            type="text" 
            placeholder="Buscar en mensajes..." 
            className="bg-transparent border-none focus:outline-none ml-3 w-full text-[#e0e0e0] placeholder-[#757575]"
          />
        </div>

        {/* Messages List */}
        {loading ? (
          <div className="text-center text-[#888] py-4">Cargando mensajes...</div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-center space-x-4 p-4 rounded-2xl bg-[#0c0c0c] shadow-sm border ${msg.unread ? 'border-l-4 border-l-[#d4af37] border-[#1a1a1a]' : 'border-[#1a1a1a]'}`}>
                <div className="relative flex-shrink-0">
                  {msg.isGroup ? (
                    <div className="relative w-12 h-12">
                      <img src={msg.avatar} alt={msg.name} className="w-full h-full rounded-full object-cover" />
                      <div className="absolute -bottom-1 -left-1 bg-[#d4af37] rounded-full p-1 border-2 border-[#050505]">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                          <circle cx="9" cy="7" r="4"></circle>
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                        </svg>
                      </div>
                    </div>
                  ) : (
                    <>
                      <img src={msg.avatar} alt={msg.name} className="w-12 h-12 rounded-full object-cover" />
                      {msg.unread && (
                         <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#d4af37] border-2 border-[#050505] rounded-full"></div>
                      )}
                    </>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={`text-base font-serif font-bold truncate ${msg.unread ? 'text-white' : 'text-[#e0e0e0]'}`}>{msg.name}</h3>
                    <span className="text-[10px] font-medium text-[#888] flex-shrink-0">{msg.time}</span>
                  </div>
                  <p className={`text-sm truncate ${msg.unread ? 'text-[#e0e0e0] font-medium' : 'text-[#888]'}`}>{msg.preview}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
