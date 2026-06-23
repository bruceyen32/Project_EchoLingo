import { useState, useEffect, useRef } from 'react';
import { UserWord } from '../types';
import { motion } from 'motion/react';
import { Pause, Play, SkipForward, CheckCircle2, ChevronDown } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function PlayerView({ words: initialWords, onClose }: { words: UserWord[], onClose: () => void }) {
  const [activeWords, setActiveWords] = useState<UserWord[]>(initialWords);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(-1);
  const [speechStage, setSpeechStage] = useState<'word'|'meaning'|'sentence'>('word');
  
  const synth = window.speechSynthesis;
  const currentUtterance = useRef<SpeechSynthesisUtterance | null>(null);

  // Setup Media Session API for background playback controls
  useEffect(() => {
    if ('mediaSession' in navigator) {
      const session = navigator.mediaSession;
      
      // Set metadata
      const w = activeWords[currentIndex];
      if (w) {
        session.metadata = new MediaMetadata({
          title: w.word,
          artist: 'EchoLingo',
          album: 'English Learning',
          artwork: [
            {
              src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect fill="%230f172a" width="96" height="96"/><rect fill="url(%23grad)" width="96" height="96"/><text x="50%" y="50%" font-size="50" font-weight="bold" text-anchor="middle" dominant-baseline="central" fill="white" font-family="system-ui">E</text><defs><linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:%2314b8a6"/><stop offset="100%" style="stop-color:%236366f1"/></linearGradient></defs></svg>',
              sizes: '96x96',
              type: 'image/svg+xml',
            }
          ]
        });
      }

      // Handle play/pause button
      session.setActionHandler('play', () => {
        setIsPlaying(true);
      });
      session.setActionHandler('pause', () => {
        setIsPlaying(false);
      });

      // Handle next/previous
      session.setActionHandler('nexttrack', () => {
        handleNext();
      });
      session.setActionHandler('previoustrack', () => {
        if (currentIndex > 0) {
          synth.cancel();
          setCurrentIndex(prev => prev - 1);
        }
      });

      // Update playback state
      session.playbackState = isPlaying ? 'playing' : 'paused';
    }
  }, [currentIndex, isPlaying, activeWords]);
  
  const handleNext = () => {
    synth.cancel();
    if (currentIndex + 1 < activeWords.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setCurrentIndex(0);
    }
  };
  
  const speak = (text: string, lang: string = 'en-US', onEnd?: () => void) => {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    
    u.onend = () => {
      // Add a small pause after speaking
      setTimeout(() => {
        if (isPlaying) onEnd?.();
      }, 800);
    };
    
    currentUtterance.current = u;
    synth.speak(u);
  };

  const playSequence = () => {
    if (!activeWords || activeWords.length === 0 || currentIndex >= activeWords.length) {
      setIsPlaying(false);
      return;
    }

    const wordObj = activeWords[currentIndex];

    // Word
    setSpeechStage('word');
    setCurrentSentenceIndex(-1);
    speak(wordObj.word, 'en-US', () => {
      // Meaning
      setSpeechStage('meaning');
      speak(wordObj.meaning, 'zh-TW', () => {
        // Sentences
        setSpeechStage('sentence');
        let sIdx = 0;
        const playNextSentence = () => {
          if (!isPlaying) return;
          if (sIdx < wordObj.sentences.length) {
             setCurrentSentenceIndex(sIdx);
             speak(wordObj.sentences[sIdx], 'en-US', () => {
               sIdx++;
               playNextSentence();
             });
          } else {
            // Next Word
            if (currentIndex + 1 < activeWords.length) {
              setCurrentIndex(prev => prev + 1);
            } else {
              // Loop back indefinitely
              setCurrentIndex(0);
            }
          }
        };
        playNextSentence();
      });
    });
  };

  useEffect(() => {
    if (isPlaying && activeWords.length > 0) {
      playSequence();
    } else if (activeWords.length === 0) {
      synth.cancel();
    } else {
      synth.cancel();
    }
    return () => synth.cancel();
  }, [currentIndex, isPlaying, activeWords.length]);

  const handleToggle = () => {
    if (isPlaying) {
      synth.cancel();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  const markMastered = async () => {
    const w = activeWords[currentIndex];
    if (w && w.id) {
      await updateDoc(doc(db, 'userWords', w.id), { status: 'mastered' });
    }
    const newWords = activeWords.filter(aw => aw.id !== w.id);
    setActiveWords(newWords);
    
    synth.cancel();
    if (newWords.length === 0) {
      setIsPlaying(false);
      onClose();
    } else {
      setCurrentIndex(prev => (prev >= newWords.length ? 0 : prev));
    }
  };

  if (!activeWords || activeWords.length === 0) return null;

  const w = activeWords[currentIndex];

  return (
    <div className="fixed inset-0 backdrop-blur-3xl bg-[#0f172a]/95 z-50 flex flex-col w-full h-full">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full px-6 pt-12 pb-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-shrink-0">
          <button onClick={() => { synth.cancel(); onClose(); }} className="w-12 h-12 flex items-center justify-center backdrop-blur-xl bg-white/5 border border-white/10 rounded-full text-slate-300 hover:bg-white/10">
            <ChevronDown className="w-6 h-6" />
          </button>
          <div className="text-xs font-bold text-teal-400 uppercase tracking-widest px-4 py-2 bg-white/5 rounded-full border border-white/10">
            {currentIndex + 1} / {activeWords.length}
          </div>
        </div>

        {/* Content Area - Scrollable if needed */}
        <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center space-y-10 px-2 text-center py-4">
          {speechStage === 'word' && (
            <motion.h1 
              key={`${w.word}-word`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-5xl md:text-6xl font-light tracking-tight text-white drop-shadow-2xl"
            >
              {w.word}
            </motion.h1>
          )}

          {speechStage === 'meaning' && (
            <motion.div 
              key={`${w.word}-meaning`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-4xl text-teal-400 italic font-serif leading-relaxed"
            >
              「{w.meaning}」
            </motion.div>
          )}

          {speechStage === 'sentence' && currentSentenceIndex >= 0 && currentSentenceIndex < w.sentences.length && (
            <motion.div 
              key={`${w.word}-s-${currentSentenceIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl text-slate-100 leading-snug font-medium w-full"
            >
              {w.sentences[currentSentenceIndex]}
            </motion.div>
          )}
        </div>

        {/* Controls block at bottom */}
        <div className="h-28 sm:h-32 backdrop-blur-xl bg-white/5 border border-white/10 rounded-[40px] px-6 sm:px-8 flex items-center justify-between shadow-2xl mt-4 flex-shrink-0">
          <button 
            onClick={markMastered}
            className="flex flex-col items-center gap-2 text-indigo-300 hover:text-indigo-200 transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/20 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </button>

          <button 
            onClick={handleToggle}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-teal-400 text-slate-900 flex items-center justify-center shadow-[0_0_30px_rgba(45,212,191,0.4)] cursor-pointer active:scale-95 transition-all"
          >
            {isPlaying ? <Pause className="w-8 h-8 sm:w-10 sm:h-10" fill="currentColor"/> : <Play className="w-8 h-8 sm:w-10 sm:h-10 ml-1" fill="currentColor"/>}
          </button>

          <button 
             onClick={handleNext}
             className="flex flex-col items-center gap-2 text-slate-300 hover:text-white transition-colors"
          >
            <div className="w-12 h-12 rounded-full border border-transparent hover:border-white/10 hover:bg-white/10 flex items-center justify-center">
              <SkipForward className="w-6 h-6" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
