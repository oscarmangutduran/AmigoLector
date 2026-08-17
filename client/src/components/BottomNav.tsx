import { BookOpen, Users, MessageSquare, User, Home } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const navItems = [
    { id: 'feed', icon: Home, label: 'Muro' },
    { id: 'library', icon: BookOpen, label: 'Libros' },
    { id: 'community', icon: Users, label: 'Amigos' },
    { id: 'rooms', icon: MessageSquare, label: 'Salas' }, // Using MessageSquare for Salas/Chat
    { id: 'profile', icon: User, label: 'Perfil' },
  ];

  return (
    <div className="fixed bottom-0 w-full max-w-md mx-auto bg-[#050505] border-t border-[#1a1a1a] pb-safe z-50">
      <div className="flex justify-around items-center p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id || (item.id === 'rooms' && activeTab === 'chat');
          
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center space-y-1 w-16 ${
                isActive ? 'text-[#d4af37]' : 'text-[#888]'
              }`}
            >
              <div className={`${isActive ? 'bg-[#1a1a1a] rounded-full p-1' : 'p-1'}`}>
                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className={`text-[10px] ${isActive ? 'font-medium' : 'font-normal'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
