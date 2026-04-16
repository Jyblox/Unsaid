import React from 'react';
import { db, auth, collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, deleteDoc, doc, OperationType, handleFirestoreError, updateDoc } from '../lib/firebase';
import { Send, Trash2, MessageSquare, Heart, Edit3, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Comment {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: any;
  likesCount: number;
}

export const CommentSection: React.FC<{ letterId: string }> = ({ letterId }) => {
  const [comments, setComments] = React.useState<Comment[]>([]);
  const [newComment, setNewComment] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editContent, setEditContent] = React.useState('');

  React.useEffect(() => {
    const q = query(
      collection(db, 'letters', letterId, 'comments'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Comment[];
      setComments(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `letters/${letterId}/comments`);
    });

    return () => unsubscribe();
  }, [letterId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !newComment.trim()) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'letters', letterId, 'comments'), {
        content: newComment.trim(),
        authorId: auth.currentUser.uid,
        authorName: auth.currentUser.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
        likesCount: 0
      });
      setNewComment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `letters/${letterId}/comments`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (comment: Comment) => {
    try {
      const commentRef = doc(db, 'letters', letterId, 'comments', comment.id);
      await updateDoc(commentRef, {
        likesCount: (comment.likesCount || 0) + 1
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `letters/${letterId}/comments/${comment.id}`);
    }
  };

  const handleEdit = async (commentId: string) => {
    if (!editContent.trim()) return;
    try {
      const commentRef = doc(db, 'letters', letterId, 'comments', commentId);
      await updateDoc(commentRef, {
        content: editContent.trim()
      });
      setEditingId(null);
      setEditContent('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `letters/${letterId}/comments/${commentId}`);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!window.confirm('Delete this response?')) return;
    try {
      await deleteDoc(doc(db, 'letters', letterId, 'comments', commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `letters/${letterId}/comments/${commentId}`);
    }
  };

  return (
    <div className="mt-6 pt-6 border-t border-white/5 space-y-6">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/30 mb-4">
        <MessageSquare className="w-3 h-3" />
        {comments.length} Whispered Responses
      </div>

      <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        <AnimatePresence initial={false}>
          {comments.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="group/comment"
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] text-[#c4a484] font-medium uppercase tracking-wider">{comment.authorName}</span>
                    <span className="text-[8px] text-white/20 uppercase tracking-widest">
                      {comment.createdAt?.toDate ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(comment.createdAt.toDate()) : '...'}
                    </span>
                  </div>
                  
                  {editingId === comment.id ? (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="text"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="flex-1 bg-white/5 border border-[#c4a484]/30 py-1 px-2 text-xs text-white/80 font-serif italic outline-none"
                        autoFocus
                      />
                      <button onClick={() => handleEdit(comment.id)} className="text-[#c4a484] hover:text-white transition-colors">
                        <Check className="w-3 h-3" />
                      </button>
                      <button onClick={() => setEditingId(null)} className="text-white/20 hover:text-white transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-white/70 text-xs font-serif italic leading-relaxed">{comment.content}</p>
                  )}

                  <div className="flex items-center gap-4 mt-2">
                    <button 
                      onClick={() => handleLike(comment)}
                      className="flex items-center gap-1.5 group/like-btn"
                    >
                      <Heart className={`w-3 h-3 transition-colors ${comment.likesCount > 0 ? 'fill-[#c4a484] text-[#c4a484]' : 'text-white/10 group-hover/like-btn:text-[#c4a484]'}`} />
                      <span className="text-[8px] uppercase tracking-widest text-white/20 group-hover/like-btn:text-white/40">
                        {comment.likesCount > 0 ? comment.likesCount : 'Echo'}
                      </span>
                    </button>
                    
                    {auth.currentUser?.uid === comment.authorId && !editingId && (
                      <div className="flex items-center gap-3 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditContent(comment.content);
                          }}
                          className="text-white/10 hover:text-[#c4a484] transition-colors"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDelete(comment.id)}
                          className="text-white/10 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {auth.currentUser ? (
        <form onSubmit={handleSubmit} className="relative mt-4">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Whisper back..."
            className="w-full bg-white/[0.02] border border-white/5 py-3 px-4 pr-12 text-xs text-white/80 font-serif italic focus:border-[#c4a484]/30 outline-none transition-all"
          />
          <button
            type="submit"
            disabled={isSubmitting || !newComment.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#c4a484] hover:text-white disabled:opacity-30 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <p className="text-[9px] uppercase tracking-widest text-white/20 text-center italic">Sign in to whisper a response</p>
      )}
    </div>
  );
};
