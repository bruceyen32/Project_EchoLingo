import { Headphones } from 'lucide-react';
import { motion } from 'motion/react';

export default function LoginView({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center space-y-6 text-center backdrop-blur-xl bg-white/5 border border-white/10 rounded-[40px] p-10 shadow-2xl"
      >
        <div className="w-20 h-20 bg-gradient-to-br from-teal-400 to-indigo-500 rounded-3xl flex items-center justify-center text-slate-900 shadow-[0_0_30px_rgba(45,212,191,0.4)]">
          <Headphones size={40} />
        </div>
        <div className="space-y-3">
          <h1 className="text-4xl font-light tracking-tight text-white">EchoLingo</h1>
          <p className="text-slate-400 text-lg leading-relaxed max-w-xs">
            Learn English effortlessly while commuting or jogging through spaced audio repetition.
          </p>
        </div>
      </motion.div>
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        onClick={onLogin}
        className="backdrop-blur-xl bg-white/10 border border-white/20 text-white px-8 py-4 rounded-2xl font-bold uppercase tracking-widest shadow-xl hover:bg-white/20 active:scale-95 transition-all w-full max-w-sm flex justify-center items-center gap-3"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5">
          <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        Continue with Google
      </motion.button>
    </div>
  );
}
