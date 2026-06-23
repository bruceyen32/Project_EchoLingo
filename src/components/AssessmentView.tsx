import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';
import type { Question } from '../types';

export default function AssessmentView({ onComplete }: { onComplete: (level: number) => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const fetchAssessment = () => {
    setLoading(true);
    setError(null);
    fetch('/api/generate-assessment', { 
      method: 'POST',
      headers: {
        'x-gemini-api-key': localStorage.getItem('gemini-api-key') || ''
      }
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
           throw new Error(data.error || 'Failed to fetch assessment');
        }
        setQuestions(data.questions || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAssessment();
  }, []);

  const handleAnswer = async (answer: string) => {
    const q = questions[currentIndex];
    let newScore = score;
    if (answer === q.answer) {
      newScore += 1;
    }
    setScore(newScore);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setLoading(true);
      const res = await fetch('/api/evaluate-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: newScore })
      });
      const data = await res.json();
      onComplete(data.level);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-teal-400 space-y-4 pt-32">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="text-sm uppercase tracking-widest font-bold text-slate-300">Analyzing your level...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-6 pt-32">
        <div className="text-red-400 text-center">
           <p className="font-medium text-lg mb-2">Something went wrong</p>
           <p className="text-slate-400 text-sm">{error}</p>
        </div>
        <button 
          onClick={fetchAssessment}
          className="px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 rounded-2xl text-xs font-bold uppercase tracking-widest text-teal-300 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (questions.length === 0) return null;

  const currentQ = questions[currentIndex];

  return (
    <div className="p-6 pt-12 space-y-8">
      <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-6 shadow-2xl">
        <div className="flex justify-between text-[10px] uppercase tracking-widest text-teal-400 font-bold mb-3">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{Math.round(((currentIndex) / questions.length) * 100)}%</span>
        </div>
        <div className="bg-white/10 h-1.5 w-full rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-teal-400 shadow-[0_0_10px_rgba(45,212,191,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-[32px] p-6 shadow-2xl space-y-8"
        >
          <h2 className="text-2xl leading-relaxed text-slate-100 font-light">
            {currentQ.text}
          </h2>
          <div className="flex flex-col gap-3">
            {currentQ.options.map((opt) => (
              <button
                key={opt}
                onClick={() => handleAnswer(opt)}
                className="w-full text-left p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all font-medium text-lg active:scale-[0.98] text-slate-200"
              >
                {opt}
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
