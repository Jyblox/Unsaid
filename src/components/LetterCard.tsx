import React from 'react';
import { db, auth, doc, updateDoc, deleteDoc, OperationType, handleFirestoreError } from '../lib/firebase';
import { Heart, Trash2, Globe, Lock, User, Calendar, Share2, Check, Edit3, X, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LetterForm } from './LetterForm';
import { CommentSection } from './CommentSection';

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

export const LetterCard: React.FC<{ letter: Letter, onAuthorClick?: (authorId: string) => void }> = ({ letter, onAuthorClick }) => {
  const isOwner = auth.currentUser?.uid === letter.authorId;
  const [isLiking, setIsLiking] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [showComments, setShowComments] = React.useState(false);

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);
    try {
      const letterRef = doc(db, 'letters', letter.id);
      await updateDoc(letterRef, {
        likesCount: letter.likesCount + 1
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `letters/${letter.id}`);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}?letterId=${letter.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this unsaid word?')) return;
    try {
      await deleteDoc(doc(db, 'letters', letter.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `letters/${letter.id}`);
    }
  };

  const formattedDate = letter.createdAt?.toDate 
    ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(letter.createdAt.toDate())
    : 'Recently';

  const isRevealed = letter.revealAt?.toDate && letter.revealAt.toDate() <= new Date();
  const isScheduled = !isRevealed;
  
  const revealDate = letter.revealAt?.toDate 
    ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' }).format(letter.revealAt.toDate())
    : '';

  const canShare = letter.isPublic && isRevealed;
  const canEdit = isOwner && (!letter.isPublic || isScheduled);

  if (isEditing) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-[#161616] p-1 border border-[#c4a484]/30"
      >
        <div className="flex justify-end p-4">
          <button 
            onClick={() => setIsEditing(false)}
            className="text-white/40 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <LetterForm 
          onSuccess={() => setIsEditing(false)} 
          initialData={{
            id: letter.id,
            content: letter.content,
            recipient: letter.recipient,
            mood: letter.mood,
            revealAt: letter.revealAt,
            isPublic: letter.isPublic
          }} 
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-[#161616] p-8 border-l-2 border-transparent hover:border-[#c4a484] transition-all group relative overflow-hidden"
    >
      <div className="flex items-start justify-between mb-6">
        <div 
          className={`flex items-center gap-4 ${onAuthorClick ? 'cursor-pointer group/author' : ''}`}
          onClick={() => onAuthorClick?.(letter.authorId)}
        >
          <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover/author:border-[#c4a484]/50 transition-colors">
            <User className="w-5 h-5 text-white/20 group-hover/author:text-[#c4a484]/50 transition-colors" />
          </div>
          <div>
            <h3 className="text-[11px] uppercase tracking-widest text-[#c4a484] group-hover/author:underline underline-offset-4">{letter.authorName}</h3>
            <p className="text-[9px] text-white/30 uppercase tracking-[0.2em]">{formattedDate}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3">
            {letter.isPublic ? (
              <Globe className="w-3.5 h-3.5 text-white/20" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-white/20" />
            )}
            {isOwner && (
              <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                {canEdit && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-white/20 hover:text-[#c4a484] transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  className="text-white/20 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <span className="text-[9px] uppercase tracking-widest px-2 py-1 bg-[#c4a484]/10 text-[#c4a484] border border-[#c4a484]/20">
            {letter.mood}
          </span>
        </div>
      </div>

      <div className="mb-8 relative">
        <span className="absolute -top-6 -left-2 text-6xl font-serif text-[#c4a484] opacity-10 pointer-events-none">“</span>
        <p className="text-white/40 font-serif italic text-sm mb-3 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#c4a484]/30"></span>
          To {letter.recipient}
        </p>
        <p className="text-white/90 font-serif italic text-xl leading-relaxed whitespace-pre-wrap">
          {letter.content}
        </p>
      </div>

      {isScheduled && isOwner && (
        <div className="mb-6 p-3 bg-[#c4a484]/5 border border-[#c4a484]/10 text-[10px] uppercase tracking-widest text-[#c4a484]/60 flex items-center gap-2">
          <Calendar className="w-3 h-3" />
          Scheduled for {revealDate}
        </div>
      )}

      <div className="flex items-center justify-between pt-6 border-t border-white/5">
        <div className="flex items-center gap-6">
          <button
            onClick={handleLike}
            disabled={isLiking}
            className="flex items-center gap-2 group/like"
          >
            <Heart className={`w-4 h-4 transition-colors ${letter.likesCount > 0 ? 'fill-[#c4a484] text-[#c4a484]' : 'text-white/20 group-hover/like:text-[#c4a484]'}`} />
            <span className="text-[10px] uppercase tracking-widest text-white/40">
              {letter.likesCount > 0 ? `${letter.likesCount} Echoes` : 'Support'}
            </span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 group/comment-btn"
          >
            <MessageSquare className={`w-4 h-4 transition-colors ${showComments ? 'text-[#c4a484]' : 'text-white/20 group-hover/comment-btn:text-[#c4a484]'}`} />
            <span className="text-[10px] uppercase tracking-widest text-white/40">
              Discuss
            </span>
          </button>

          {canShare && (
            <button
              onClick={handleShare}
              className="flex items-center gap-2 group/share"
            >
              <AnimatePresence mode="wait">
                {copied ? (
                  <motion.div
                    key="check"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                  >
                    <Check className="w-4 h-4 text-[#c4a484]" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="share"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                  >
                    <Share2 className="w-4 h-4 text-white/20 group-hover/share:text-[#c4a484] transition-colors" />
                  </motion.div>
                )}
              </AnimatePresence>
              <span className="text-[10px] uppercase tracking-widest text-white/40">
                {copied ? 'Copied' : 'Share'}
              </span>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <CommentSection letterId={letter.id} />
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#c4a484]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
    </motion.div>
  );
};
