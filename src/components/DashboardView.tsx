import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, setDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import type { UserProfile, UserWord } from '../types';
import { Play, Loader2, Plus, Target, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

const ClickableSentence = ({ text, onWordClick }: { text: string, onWordClick: (w: string) => void }) => {
  const words = text.split(/\s+/);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);

  return (
    <span className="leading-relaxed relative block">
      {words.map((w, i) => {
        const cleanW = w.replace(/[.,!?()"{}\[\];:^$*+=\\|/\-_~`]/g, '');
        const isActive = activeWordIndex === i;
        
        return (
          <span key={i} className="relative inline-block mr-1.5 whitespace-nowrap">
            <span 
              className={`transition-colors cursor-pointer rounded-sm px-0.5 ${isActive ? 'bg-teal-500/20 text-teal-300' : 'hover:text-teal-200'}`}
              onClick={(e) => {
                 e.stopPropagation();
                 setActiveWordIndex(isActive ? null : i);
              }}
            >
              {w}
            </span>
            {isActive && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveWordIndex(null);
                  onWordClick(cleanW);
                }}
                className="absolute -top-6 left-1/2 -translate-x-1/2 bg-teal-500 text-slate-900 rounded-full w-5 h-5 flex items-center justify-center text-xs shadow-lg hover:bg-teal-400 z-50 transition-transform scale-100"
              >
                <Plus className="w-3 h-3 border-none" />
              </button>
            )}
          </span>
        );
      })}
    </span>
  );
};

export default function DashboardView({ profile, onStartPlayer, onRetake }: { profile: UserProfile, onStartPlayer: (w: UserWord[]) => void, onRetake: () => void }) {
  const [words, setWords] = useState<UserWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMastered, setShowMastered] = useState(false);
  const [expandedWordId, setExpandedWordId] = useState<string | null>(null);
  
  const [customWordInput, setCustomWordInput] = useState('');
  const [addingCustomWord, setAddingCustomWord] = useState(false);

  const fetchWords = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(collection(db, 'userWords'), where('userId', '==', auth.currentUser.uid));
      const snap = await getDocs(q);
      const w: UserWord[] = [];
      snap.forEach(d => w.push({ id: d.id, ...d.data() } as UserWord));
      setWords(w.sort((a, b) => b.addedAt - a.addedAt));
      setLoading(false);
    } catch (err) {
      console.error("Error fetching words:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWords();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-words', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-gemini-api-key': localStorage.getItem('gemini-api-key') || ''
        },
        body: JSON.stringify({ level: profile.level, count: 5 })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate words');
      }
      
      if (data.words && auth.currentUser) {
        for (const w of data.words) {
          const ref = doc(collection(db, 'userWords'));
          const newWord: UserWord = {
            userId: auth.currentUser.uid,
            word: w.word,
            meaning: w.meaning,
            sentences: w.sentences,
            status: 'learning',
            addedAt: Date.now()
          };
          await setDoc(ref, newWord);
        }
        await fetchWords();
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message);
    }
    setGenerating(false);
  };

  const handleAddCustomWord = async (wordToFetch: string) => {
    if (!wordToFetch.trim() || !auth.currentUser) return;
    setAddingCustomWord(true);
    setError(null);
    try {
      const res = await fetch('/api/add-custom-word', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-gemini-api-key': localStorage.getItem('gemini-api-key') || ''
        },
        body: JSON.stringify({ word: wordToFetch.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add custom word');
      
      const ref = doc(collection(db, 'userWords'));
      const newWord: UserWord = {
        userId: auth.currentUser.uid,
        word: data.word,
        meaning: data.meaning,
        sentences: data.sentences,
        status: 'learning',
        addedAt: Date.now()
      };
      await setDoc(ref, newWord);
      await fetchWords();
      setCustomWordInput('');
    } catch (e: any) {
      console.error(e);
      setError(e.message);
    }
    setAddingCustomWord(false);
  };

  const updateWordStatus = async (word: UserWord, newStatus: 'learning' | 'mastered') => {
    if (word.status === newStatus || !word.id) return;
    
    // Optimistic update
    setWords(prev => prev.map(w => w.id === word.id ? { ...w, status: newStatus } : w));
    
    try {
      await updateDoc(doc(db, 'userWords', word.id), { status: newStatus });
    } catch (err) {
      console.error(err);
      // Revert on error
      fetchWords();
    }
  };

  if (loading) return <div className="p-12 flex justify-center text-neutral-500"><Loader2 className="animate-spin w-6 h-6" /></div>;

  const learningCount = words.filter(w => w.status === 'learning').length;
  const masteredCount = words.filter(w => w.status === 'mastered').length;

  const displayWords = words.filter(w => showMastered ? w.status === 'mastered' : w.status === 'learning');

  return (
    <div className="p-4 py-8 space-y-8">
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => setShowMastered(false)}
          className={`backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col justify-between relative group overflow-hidden transition-all ${!showMastered ? 'ring-2 ring-teal-500/50' : 'opacity-70'}`}
        >
          <div className="text-teal-400 text-xs uppercase tracking-widest font-bold mb-4 flex items-center justify-between w-full">
            <span className="flex items-center gap-2"><Target className="w-4 h-4" /> Level {profile.level}</span>
          </div>
          <div 
             onClick={(e) => { e.stopPropagation(); onRetake(); }}
             className="absolute top-4 right-4 text-[10px] bg-white/10 px-2 py-1 rounded text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
          >
             Retake test
          </div>
          <div className="text-4xl font-bold text-slate-100 text-left">{learningCount}</div>
        </button>
        <button
          onClick={() => setShowMastered(true)}
          className={`backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col justify-between transition-all ${showMastered ? 'ring-2 ring-indigo-500/50' : 'opacity-70'}`}
        >
          <div className="text-indigo-400 text-xs uppercase tracking-widest font-bold mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Mastered Folder
          </div>
          <div className="text-4xl font-bold text-slate-100 text-left">{masteredCount}</div>
        </button>
      </div>

      {!showMastered && words.length > 0 && learningCount > 0 && (
        <motion.button
          onClick={() => {
             const learnableWords = words.filter(w => w.status === 'learning');
             const shuffled = [...learnableWords].sort(() => 0.5 - Math.random());
             onStartPlayer(shuffled.slice(0, 5));
          }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-teal-400 hover:bg-teal-300 text-slate-900 rounded-3xl p-5 shadow-[0_0_20px_rgba(45,212,191,0.3)] flex items-center justify-center gap-3 transition-colors uppercase tracking-widest font-bold"
        >
          <div className="w-10 h-10 bg-slate-900/10 rounded-full flex items-center justify-center">
            <Play className="w-5 h-5 ml-1" fill="currentColor" />
          </div>
          <span>Start Audio Run (Max 5)</span>
        </motion.button>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-xs uppercase tracking-widest text-teal-400 font-bold">
            {showMastered ? "Mastered Words" : "Your Vocabulary"}
          </h2>
          {!showMastered && (
            <button 
              onClick={handleGenerate} 
              disabled={generating}
              className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-indigo-300 hover:text-indigo-200 disabled:opacity-50 transition-colors bg-indigo-500/20 px-3 py-1.5 rounded-full border border-indigo-500/20"
            >
              {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
              New Words
            </button>
          )}
        </div>
        
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm text-center mb-4">
            {error}
          </div>
        )}

        {!showMastered && (
          <div className="flex flex-col gap-3 mb-6 bg-white/5 p-4 rounded-3xl border border-white/10 shadow-xl">
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Type a word to learn..." 
                value={customWordInput}
                onChange={e => setCustomWordInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddCustomWord(customWordInput)}
                className="flex-1 bg-[#0f172a] border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
              />
              <button 
                onClick={() => handleAddCustomWord(customWordInput)}
                disabled={addingCustomWord || !customWordInput.trim()}
                className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-900 rounded-xl px-4 flex items-center justify-center transition-colors"
              >
                {addingCustomWord ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
              </button>
            </div>
          </div>
        )}

        {words.length === 0 && !generating && !showMastered ? (
          <div className="text-center p-12 backdrop-blur-xl bg-white/5 rounded-[32px] border border-white/10 shadow-2xl">
             <p className="text-slate-400 mb-6 text-sm">You haven't learned any words yet.</p>
             <button onClick={handleGenerate} className="px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 rounded-2xl text-xs font-bold uppercase tracking-widest text-teal-300 transition-colors">
               Generate My First Words
             </button>
          </div>
        ) : displayWords.length === 0 && !generating ? (
          <div className="text-center p-8 text-neutral-500 text-sm">
             No words in this section.
          </div>
        ) : (
          <div className="space-y-3">
            {displayWords.map(w => (
              <div key={w.id} className="relative overflow-hidden rounded-3xl group">
                <div className="absolute inset-0 flex rounded-3xl overflow-hidden">
                   {w.status === 'learning' && (
                     <div className="flex-1 bg-indigo-500/20 flex items-center justify-start px-8">
                        <CheckCircle2 className="w-6 h-6 text-indigo-400" />
                     </div>
                   )}
                   {w.status === 'mastered' && (
                     <div className="flex-1 right-0 absolute inset-y-0 w-1/2 bg-teal-500/20 flex items-center justify-end px-8">
                        <Target className="w-6 h-6 text-teal-400" />
                     </div>
                   )}
                </div>
                <motion.div
                   drag="x"
                   dragConstraints={{ left: 0, right: 0 }}
                   onDragEnd={(e, info) => {
                     if (info.offset.x > 80 && w.status === 'mastered') {
                       // dragged right => learning
                       updateWordStatus(w, 'learning');
                     } else if (info.offset.x < -80 && w.status === 'learning') {
                       // dragged left => mastered
                       updateWordStatus(w, 'mastered');
                     }
                   }}
                   className="relative p-5 rounded-3xl backdrop-blur-xl bg-[#1e293b] border border-white/10 shadow-2xl flex flex-col z-10 cursor-grab active:cursor-grabbing"
                >
                  <div 
                    className="flex justify-between items-center w-full"
                    onClick={() => setExpandedWordId(expandedWordId === w.id ? null : (w.id || null))}
                  >
                    <div>
                      <div className="font-medium text-lg text-slate-100">{w.word}</div>
                      <div className="text-slate-400 text-sm mt-1 font-serif italic">「{w.meaning}」</div>
                    </div>
                    {w.status === 'mastered' ? (
                      <CheckCircle2 className="w-6 h-6 text-indigo-400 drop-shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-teal-400 shadow-[0_0_10px_rgba(45,212,191,0.5)]" />
                    )}
                  </div>
                  
                  {expandedWordId === w.id && w.sentences && (
                    <motion.div 
                      className="mt-4 pt-4 border-t border-white/10 space-y-3"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                    >
                      {w.sentences.map((sent, idx) => (
                        <div key={idx} className="text-sm text-slate-300 leading-relaxed break-words text-left flex gap-2">
                          <span>•</span>
                          <ClickableSentence text={sent} onWordClick={handleAddCustomWord} />
                        </div>
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
