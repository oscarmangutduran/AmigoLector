import { useEffect, useState } from 'react';
import { Settings, BookOpen } from 'lucide-react';
import type { ProfileData } from '../types';

export default function ProfileScreen() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/profile')
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setLoading(false);
      });
  }, []);

  if (loading || !profile) {
    return <div className="min-h-screen bg-[#050505] flex items-center justify-center text-[#888]">Cargando perfil...</div>;
  }

  return (
    <div className="bg-[#050505] min-h-screen pb-24">
      {/* Top Bar */}
      <div className="sticky top-0 bg-[#050505] border-b border-[#1a1a1a] z-40 px-4 py-3 flex justify-between items-center">
        <button className="text-[#e0e0e0]">
          <BookOpen size={24} />
        </button>
        <h1 className="text-xl font-serif font-bold text-white">Amigo Lector</h1>
        <button className="text-[#e0e0e0]">
          <Settings size={24} />
        </button>
      </div>

      <div className="p-4 flex flex-col items-center">
        
        {/* Profile Info */}
        <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#050505] shadow-sm mb-4">
          <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
        </div>
        
        <h2 className="text-3xl font-serif font-bold text-white mb-1">{profile.name}</h2>
        <p className="text-[#888] text-sm mb-4">{profile.handle}</p>
        
        <p className="text-center text-[#e0e0e0] italic mb-6 px-4">
          "{profile.bio}"
        </p>

        <button className="bg-[#d4af37] text-[#050505] px-6 py-2 rounded-full text-sm font-medium hover:bg-[#b89528] transition-colors mb-8">
          Editar Perfil
        </button>

        {/* Stats */}
        <div className="w-full flex space-x-4 mb-6">
          <div className="flex-1 bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a] flex flex-col items-center justify-center">
            <BookOpen size={24} className="text-[#e0e0e0] mb-2" />
            <h3 className="text-2xl font-serif font-bold text-white mb-1">{profile.stats.books}</h3>
            <p className="text-[10px] text-[#888] font-bold tracking-[0.3em] text-center uppercase">LIBROS<br/>ESTE AÑO</p>
          </div>
          <div className="flex-1 bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a] flex flex-col items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e0e0e0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mb-2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
            <h3 className="text-2xl font-serif font-bold text-white mb-1">{profile.stats.pages}</h3>
            <p className="text-[10px] text-[#888] font-bold tracking-[0.3em] text-center uppercase">PÁGINAS<br/>LEÍDAS</p>
          </div>
        </div>

        {/* Challenge */}
        <div className="w-full bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a] mb-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center space-x-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h8"></path>
                <path d="M12 17v4"></path>
                <path d="M7 4h10"></path>
                <path d="M17 4v8a5 5 0 0 1-10 0V4"></path>
                <path d="M4 4h3"></path>
                <path d="M20 4h-3"></path>
              </svg>
              <h3 className="text-lg font-serif font-bold text-white">Reto de Lectura 2024</h3>
            </div>
            <span className="text-sm font-bold text-[#e0e0e0]">{profile.challenge.current} / {profile.challenge.target}</span>
          </div>
          
          <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden mb-3">
            <div className="h-full bg-[#d4af37] rounded-full" style={{ width: `${(profile.challenge.current / profile.challenge.target) * 100}%` }}></div>
          </div>
          <p className="text-xs text-[#888]">¡Vas por buen camino! 8 libros más para alcanzar tu meta.</p>
        </div>

        {/* Genres */}
        <div className="w-full mb-8">
          <h3 className="text-lg font-serif font-bold text-white mb-4">Géneros Favoritos</h3>
          <div className="flex flex-wrap gap-2">
            {profile.genres.map(genre => (
              <span key={genre} className="bg-[#1a1a1a] text-[#e0e0e0] px-4 py-1.5 rounded-full text-sm font-medium">
                {genre}
              </span>
            ))}
          </div>
        </div>

        {/* Virtual Bookshelf */}
        <div className="w-full">
          <h3 className="text-2xl font-serif font-bold text-white mb-4">Estantería Virtual</h3>
          <div className="grid grid-cols-2 gap-4">
            {profile.bookshelf.map((url, idx) => (
              <div key={idx} className="relative aspect-[2/3] rounded shadow-sm border border-[#1a1a1a] overflow-hidden bg-[#0a0a0a]">
                <img src={url} alt={`Book ${idx}`} className="absolute inset-0 w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
