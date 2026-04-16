import React from 'react';
import { db, auth, collection, addDoc, serverTimestamp, OperationType, handleFirestoreError, Timestamp, updateDoc, doc } from '../lib/firebase';
import { Send, Globe, Lock, Calendar, Smile } from 'lucide-react';
import { motion } from 'motion/react';

const MOODS = ["Joy", "Sorrow", "Anger", "Gratitude", "Love", "Reflection"];

export const LetterForm: React.FC<{ 
  onSuccess: () => void, 
  initialData?: {
    id: string;
    content: string;
    recipient: string;
    mood: string;
    revealAt: any;
    isPublic: boolean;
  }
}> = ({ onSuccess, initialData }) => {
  const [content, setContent] = React.useState(initialData?.content || '');
  const [recipient, setRecipient] = React.useState(initialData?.recipient || '');
  const [mood, setMood] = React.useState(initialData?.mood || 'Reflection');
  const [revealDate, setRevealDate] = React.useState(() => {
    if (initialData?.revealAt?.toDate) {
      const date = initialData.revealAt.toDate();
      // Format to YYYY-MM-DDTHH:mm
      return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    return '';
  });
  const [isPublic, setIsPublic] = React.useState(initialData ? initialData.isPublic : true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !content.trim()) return;

    setIsSubmitting(true);
    try {
      const path = 'letters';
      const revealAt = revealDate ? Timestamp.fromDate(new Date(revealDate)) : Timestamp.now();
      
      const letterData = {
        content: content.trim(),
        recipient: recipient.trim() || 'Someone',
        authorId: auth.currentUser.uid,
        authorName: auth.currentUser.displayName || 'Anonymous',
        isPublic,
        mood,
        revealAt,
      };

      if (initialData) {
        await updateDoc(doc(db, path, initialData.id), letterData);
      } else {
        await addDoc(collection(db, path), {
          ...letterData,
          createdAt: serverTimestamp(),
          likesCount: 0,
        });
      }

      if (!initialData) {
        setContent('');
        setRecipient('');
        setRevealDate('');
      }
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, initialData ? `letters/${initialData.id}` : 'letters');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/[0.03] p-8 border border-white/10 max-w-2xl mx-auto w-full backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#c4a484] mb-3">
              To
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Someone in the silence..."
              className="w-full bg-transparent border-b border-white/10 py-3 focus:border-[#c4a484] outline-none transition-colors text-white/90 font-serif italic text-xl"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#c4a484] mb-3">
              Mood
            </label>
            <div className="relative">
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full bg-transparent border-b border-white/10 py-3 focus:border-[#c4a484] outline-none transition-colors text-white/90 font-serif italic text-xl appearance-none cursor-pointer"
              >
                {MOODS.map(m => <option key={m} value={m} className="bg-[#161616] text-white">{m}</option>)}
              </select>
              <Smile className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 pointer-events-none" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-[0.2em] text-[#c4a484] mb-3">
            Schedule Reveal (Optional)
          </label>
          <div className="relative">
            <input
              type="datetime-local"
              value={revealDate}
              onChange={(e) => setRevealDate(e.target.value)}
              className="w-full bg-transparent border-b border-white/10 py-3 focus:border-[#c4a484] outline-none transition-colors text-white/90 font-serif italic text-xl appearance-none cursor-pointer"
            />
            <Calendar className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-[0.2em] text-[#c4a484] mb-3">
            Your Whispers
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            placeholder="What was never said..."
            className="w-full bg-transparent border-none focus:ring-0 outline-none min-h-[250px] text-white/80 font-serif italic text-2xl leading-relaxed resize-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-white/5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsPublic(true)}
              className={`text-[10px] uppercase tracking-widest transition-all ${
                isPublic ? 'text-[#c4a484]' : 'text-white/20 hover:text-white/40'
              }`}
            >
              Public Echo
            </button>
            <span className="w-1 h-1 rounded-full bg-white/10"></span>
            <button
              type="button"
              onClick={() => setIsPublic(false)}
              className={`text-[10px] uppercase tracking-widest transition-all ${
                !isPublic ? 'text-[#c4a484]' : 'text-white/20 hover:text-white/40'
              }`}
            >
              Private Keeper
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="w-full sm:w-auto px-10 py-4 bg-[#c4a484] text-[#0a0a0a] font-bold text-[11px] uppercase tracking-widest hover:bg-[#d4b494] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-[#0a0a0a]/20 border-t-[#0a0a0a] rounded-full animate-spin mx-auto" />
            ) : (
              'Release Words'
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
};
