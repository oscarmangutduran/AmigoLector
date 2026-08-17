import { BookOpen } from 'lucide-react';

export default function LoginScreen({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-[#e0e0e0]">
      <div className="w-full max-w-sm flex flex-col items-center space-y-8">
        
        {/* Logo */}
        <div className="flex flex-col items-center space-y-4">
          <div className="bg-[#1a1a1a] p-4 rounded-2xl">
            <BookOpen size={48} className="text-[#d4af37]" strokeWidth={1.5} />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-serif font-bold text-white">Amigo Lector</h1>
            <p className="text-[#888] mt-2">Tu próxima gran historia te espera.</p>
          </div>
        </div>

        {/* Form */}
        <div className="w-full space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#e0e0e0]">Correo electrónico o Usuario</label>
            <input 
              type="text" 
              placeholder="tucorreo@ejemplo.com"
              className="w-full px-4 py-3 rounded-xl bg-[#0c0c0c] border border-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#d4af37] text-[#e0e0e0]"
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#e0e0e0]">Contraseña</label>
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#0c0c0c] border border-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#d4af37] text-[#e0e0e0]"
            />
          </div>

          <button 
            onClick={onLogin}
            className="w-full bg-[#d4af37] hover:bg-[#b89528] text-[#050505] py-3.5 rounded-xl font-medium transition-colors mt-2"
          >
            Iniciar Sesión
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center w-full space-x-4">
          <div className="flex-1 h-[1px] bg-[#1a1a1a]"></div>
          <span className="text-sm text-[#888]">o continuar con</span>
          <div className="flex-1 h-[1px] bg-[#1a1a1a]"></div>
        </div>

        {/* Social Logins */}
        <div className="w-full space-y-3">
          <button className="w-full flex items-center justify-center space-x-2 bg-[#0c0c0c] border border-[#1a1a1a] py-3.5 rounded-xl font-medium text-[#e0e0e0] hover:bg-[#1a1a1a] transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>Continuar con Google</span>
          </button>
          
          <button className="w-full flex items-center justify-center space-x-2 bg-[#111] text-[#e0e0e0] py-3.5 rounded-xl font-medium hover:bg-black transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.365 7.112c.792-.958 1.325-2.32.179-3.77-1.258-.094-2.733.676-3.574 1.654-.748.875-1.353 2.298-.124 3.738 1.401.125 2.727-.664 3.519-1.622zM17.152 20.73c1.077-.046 2.029-.444 3.076-2.062 1.056-1.637 2.164-4.517 2.164-4.517s-1.848-.737-1.879-2.853c-.035-2.476 1.954-3.518 1.954-3.518s-1.63-2.316-4.041-2.348c-1.748-.023-3.167 1.168-4.053 1.168-.87 0-2.083-1.073-3.486-1.073-2.001 0-4.07 1.332-5.111 3.238-2.184 3.994-.852 10.375 1.554 13.992 1.096 1.65 2.457 3.35 4.195 3.303 1.688-.047 2.378-1.082 4.316-1.082 1.921 0 2.536 1.082 4.311 1.052z"/>
            </svg>
            <span>Continuar con Apple</span>
          </button>
        </div>

        {/* Links */}
        <div className="flex flex-col items-center space-y-4 pt-4">
          <a href="#" className="text-[#888] text-sm hover:text-[#e0e0e0]">¿Olvidaste tu contraseña?</a>
          <p className="text-sm text-[#888]">
            ¿No tienes una cuenta? <a href="#" className="font-medium text-[#e0e0e0] hover:underline">Crear una cuenta</a>
          </p>
        </div>

      </div>
    </div>
  );
}
