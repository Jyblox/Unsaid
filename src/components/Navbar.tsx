import React from 'react';
import { Auth } from './Auth';
import { Feather } from 'lucide-react';

export const Navbar: React.FC = () => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/80 backdrop-blur-md border-b border-white/5">
      <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-serif italic text-2xl tracking-[0.2em] text-[#c4a484] uppercase">Whisper</span>
        </div>
        <Auth />
      </div>
    </nav>
  );
};
