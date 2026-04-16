import React from 'react';
import { Navbar } from './components/Navbar';
import { Auth } from './components/Auth';
import { LetterForm } from './components/LetterForm';
import { LetterCard } from './components/LetterCard';
import { auth, db, collection, query, where, orderBy, onSnapshot, OperationType, handleFirestoreError, doc, getDoc } from './lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { PenLine, MessageSquareQuote, Heart, Sparkles } from 'lucide-react';

interface Letter {
  id: string;
  content: string;
  recipient: string;
  authorId: string;
  authorName: string;
  isPublic: boolean;
  mood: string;
  revealAt: any;
  createdAt: any;
  likesCount: number;
}

export default function App() {
  const [user, setUser] = React.useState(auth.currentUser);
  const [letters, setLetters] = React.useState<Letter[]>([]);
  const [view, setView] = React.useState<'feed' | 'my-words' | 'write' | 'single' | 'profile'>('feed');
  const [loading, setLoading] = React.useState(true);
  const [singleLetter, setSingleLetter] = React.useState<Letter | null>(null);
  const [profileId, setProfileId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const letterId = params.get('letterId');
    const authorId = params.get('authorId');
    
    if (letterId) {
      setView('single');
      fetchSingleLetter(letterId);
    } else if (authorId) {
      setProfileId(authorId);
      setView('profile');
    }
  }, []);

  const fetchSingleLetter = async (id: string) => {
    setLoading(true);
    try {
      const docRef = doc(db, 'letters', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as any;
        // Check if revealed
        const revealAt = data.revealAt?.toDate();
        if (data.isPublic && revealAt <= new Date()) {
          setSingleLetter({ id: docSnap.id, ...data } as Letter);
        } else {
          setSingleLetter(null);
        }
      } else {
        setSingleLetter(null);
      }
    } catch (error) {
      console.error('Error fetching letter:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearSingleLetter = () => {
    setSingleLetter(null);
    setProfileId(null);
    setView('feed');
    window.history.replaceState({}, '', window.location.pathname);
  };

  const handleAuthorClick = (authorId: string) => {
    setProfileId(authorId);
    setView('profile');
    window.history.pushState({}, '', `?authorId=${authorId}`);
  };

  React.useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u);
      if (!u && view === 'my-words') setView('feed');
    });
    return () => unsubscribe();
  }, [view]);

  React.useEffect(() => {
    if (view === 'single') return;
    setLoading(true);
    let q;
    const lettersCol = collection(db, 'letters');

    if (view === 'feed') {
      q = query(
        lettersCol,
        where('isPublic', '==', true),
        where('revealAt', '<=', new Date()),
        orderBy('revealAt', 'desc')
      );
    } else if (view === 'my-words' && user) {
      q = query(
        lettersCol,
        where('authorId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
    } else if (view === 'profile' && profileId) {
      q = query(
        lettersCol,
        where('authorId', '==', profileId),
        where('isPublic', '==', true),
        where('revealAt', '<=', new Date()),
        orderBy('revealAt', 'desc')
      );
    } else {
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newLetters = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Letter[];
      setLetters(newLetters);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'letters');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [view, user, profileId]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-[#c4a484]/30">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 pt-32 pb-24">
        {/* Hero Section */}
        <div className="mb-20">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <h1 className="text-6xl sm:text-7xl font-serif italic mb-8 tracking-tight leading-[1.1]">
              Shared <span className="text-[#c4a484]">Whispers</span>
            </h1>
            <div className="flex items-center gap-4 mb-8">
              <span className="w-12 h-[1px] bg-[#c4a484]"></span>
              <p className="text-white/40 uppercase tracking-[0.3em] text-[10px]">A Sanctuary for the Unsaid</p>
            </div>
          </motion.div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-12 mb-16 border-b border-white/5">
          <button
            onClick={() => { setView('feed'); clearSingleLetter(); }}
            className={`pb-4 text-[11px] uppercase tracking-[0.2em] transition-all relative ${
              view === 'feed' || view === 'single' || view === 'profile' ? 'text-[#c4a484]' : 'text-white/30 hover:text-white/60'
            }`}
          >
            {view === 'profile' ? 'User Profile' : 'Latest Echoes'}
            {(view === 'feed' || view === 'single' || view === 'profile') && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c4a484]" />}
          </button>
          <button
            onClick={() => { setView('write'); setSingleLetter(null); }}
            className={`pb-4 text-[11px] uppercase tracking-[0.2em] transition-all relative ${
              view === 'write' ? 'text-[#c4a484]' : 'text-white/30 hover:text-white/60'
            }`}
          >
            Leave a Whisper
            {view === 'write' && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c4a484]" />}
          </button>
          {user && (
            <button
              onClick={() => { setView('my-words'); setSingleLetter(null); }}
              className={`pb-4 text-[11px] uppercase tracking-[0.2em] transition-all relative ${
                view === 'my-words' ? 'text-[#c4a484]' : 'text-white/30 hover:text-white/60'
              }`}
            >
              My Archive
              {view === 'my-words' && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c4a484]" />}
            </button>
          )}
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {view === 'single' ? (
            <motion.div
              key="single"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-2xl mx-auto"
            >
              {loading ? (
                <div className="h-80 bg-[#161616] animate-pulse" />
              ) : singleLetter ? (
                <LetterCard letter={singleLetter} onAuthorClick={handleAuthorClick} />
              ) : (
                <div className="text-center py-32 bg-[#161616]">
                  <p className="text-white/20 font-serif italic text-2xl">
                    This whisper has faded or is not yet ready to be heard.
                  </p>
                  <button
                    onClick={clearSingleLetter}
                    className="mt-8 text-[10px] uppercase tracking-widest text-[#c4a484] hover:text-white transition-colors"
                  >
                    Return to the Echoes
                  </button>
                </div>
              )}
            </motion.div>
          ) : view === 'write' ? (
            <div key="write">
              {!user ? (
                <div className="text-center py-32 bg-white/[0.02] border border-white/5">
                  <h2 className="text-2xl font-serif italic text-white/80 mb-4">Identify yourself to the silence</h2>
                  <p className="text-white/30 text-xs uppercase tracking-widest mb-8">Your whispers require a keeper.</p>
                  <Auth />
                </div>
              ) : (
                <LetterForm onSuccess={() => setView('feed')} />
              )}
            </div>
          ) : (
            <motion.div
              key={view}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/5 border border-white/5"
            >
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-80 bg-[#161616] animate-pulse" />
                ))
              ) : letters.length > 0 ? (
                letters.map((letter) => (
                  <LetterCard key={letter.id} letter={letter} onAuthorClick={handleAuthorClick} />
                ))
              ) : (
                <div className="col-span-full text-center py-32 bg-[#161616]">
                  <p className="text-white/20 font-serif italic text-2xl">
                    {view === 'feed' ? 'The void is silent.' : 'Your archive is empty.'}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-20 text-center border-t border-white/5">
        <div className="logo font-serif italic text-xl tracking-[0.3em] text-[#c4a484]/40 mb-4 uppercase">Unsaid</div>
        <p className="text-white/20 text-[10px] uppercase tracking-[0.4em]">
          Shared Whispers &bull; {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
