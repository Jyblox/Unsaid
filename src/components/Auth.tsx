import React from 'react';
import { auth, googleProvider, signInWithPopup, signOut } from '../lib/firebase';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';

export const Auth: React.FC = () => {
  const [user, setUser] = React.useState(auth.currentUser);

  React.useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (user) {
    return (
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || ''} className="w-8 h-8 rounded-full border border-white/10" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
              <UserIcon className="w-4 h-4 text-white/30" />
            </div>
          )}
          <span className="text-[11px] uppercase tracking-widest text-white/50 hidden sm:inline">{user.displayName}</span>
        </div>
        <button
          onClick={handleLogout}
          className="text-[11px] uppercase tracking-widest text-white/30 hover:text-[#c4a484] transition-colors"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="px-6 py-2 border border-[#c4a484]/30 text-[#c4a484] text-[11px] uppercase tracking-widest hover:bg-[#c4a484] hover:text-[#0a0a0a] transition-all"
    >
      Sign In
    </button>
  );
};
