import { useEffect, useState } from 'react';
import { Heart, MessageCircle, Bookmark, PenLine } from 'lucide-react';
import type { Post } from '../types';

export default function FeedScreen() {
  const [feed, setFeed] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/feed')
      .then(res => res.json())
      .then(data => {
        setFeed(data);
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

      {/* Input Area */}
      <div className="bg-[#0c0c0c] m-4 p-4 rounded-2xl shadow-sm border border-[#1a1a1a] flex items-center space-x-3">
        <img src="https://i.pravatar.cc/150?u=elenatorres" alt="User" className="w-10 h-10 rounded-full object-cover" />
        <div className="flex-1 bg-[#050505] px-4 py-2.5 rounded-full text-[#888] text-sm flex items-center justify-between">
          <span>¿Qué estás leyendo ahora?</span>
          <PenLine size={16} className="text-[#e0e0e0]" />
        </div>
      </div>

      {/* Feed Posts */}
      <div className="px-4 space-y-4">
        {loading ? (
          <div className="text-center text-[#888] py-8">Cargando muro...</div>
        ) : (
          feed.map((post) => (
            <div key={post.id} className="bg-[#0c0c0c] rounded-2xl p-4 shadow-sm border border-[#1a1a1a]">
              
              {/* Header */}
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center space-x-3">
                  <img src={post.user.avatar} alt={post.user.name} className="w-10 h-10 rounded-full object-cover" />
                  <div>
                    <h3 className="font-medium text-[#e0e0e0] text-sm">{post.user.name}</h3>
                    <p className="text-xs text-[#888]">{post.action}</p>
                  </div>
                </div>
                <span className="text-xs text-[#888]">{post.time}</span>
              </div>

              {/* Book Info (if any) */}
              {post.book && (
                <div className="flex space-x-4 mb-4 items-center">
                  <img src={post.book.cover} alt={post.book.title} className="w-16 h-24 object-cover rounded shadow-sm border border-[#1a1a1a]" />
                  <div>
                    <h4 className="font-serif font-bold text-lg text-white">{post.book.title}</h4>
                    <div className="flex items-center space-x-1 mt-1 text-[#d4af37]">
                      {[1, 2, 3, 4, 5].map((star) => (
                         <svg key={star} className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                           <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                         </svg>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Text Content */}
              {post.content && (
                <p className="text-[#e0e0e0] text-sm leading-relaxed mb-4">
                  {post.content}
                </p>
              )}

              {/* Image Content */}
              {post.image && (
                <div className="mb-4 rounded-xl overflow-hidden border border-[#1a1a1a]">
                  <img src={post.image} alt="Post content" className="w-full h-auto object-cover" />
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center space-x-6 text-[#888]">
                  <button className="flex items-center space-x-1.5 hover:text-red-500 transition-colors">
                    <Heart size={18} />
                    <span className="text-sm">{post.likes}</span>
                  </button>
                  <button className="flex items-center space-x-1.5 hover:text-[#e0e0e0] transition-colors">
                    <MessageCircle size={18} />
                    <span className="text-sm">{post.comments}</span>
                  </button>
                </div>
                <button className="text-[#888] hover:text-[#e0e0e0] transition-colors">
                  <Bookmark size={18} />
                </button>
              </div>

            </div>
          ))
        )}
      </div>
    </div>
  );
}
