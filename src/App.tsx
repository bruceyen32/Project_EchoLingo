/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import type { UserProfile } from './types';
import LoginView from './components/LoginView';
import AssessmentView from './components/AssessmentView';
import DashboardView from './components/DashboardView';
import PlayerView from './components/PlayerView';
import { Settings } from 'lucide-react';

function SettingsModal({ onClose }: { onClose: () => void }) {
  const [key, setKey] = useState(localStorage.getItem('gemini-api-key') || '');
  return (
    <div className="fixed inset-0 bg-[#0f172a]/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-[#1e293b] p-6 rounded-3xl w-full max-w-sm space-y-4 border border-white/10 shadow-2xl relative">
        <h2 className="text-xl font-bold text-white">Settings</h2>
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-2">Gemini API Key</label>
          <input 
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="w-full bg-[#0f172a] border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
            placeholder="Enter your API key"
          />
          <p className="text-[10px] text-slate-500 mt-2">Provides custom AI access. Stored locally in your browser.</p>
        </div>
        <div className="flex justify-end pt-4">
          <button 
            onClick={() => { localStorage.setItem('gemini-api-key', key.trim()); onClose(); }}
            className="px-6 py-2 bg-teal-500 hover:bg-teal-400 text-slate-900 font-bold rounded-xl text-sm transition-colors"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'assessment' | 'dashboard' | 'player'>('dashboard');
  const [playerWords, setPlayerWords] = useState<any[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'users', u.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const p = docSnap.data() as UserProfile;
          setProfile(p);
          if (!p.assessed) {
            setCurrentView('assessment');
          } else {
            setCurrentView('dashboard');
          }
        } else {
          // Create default profile
          const newProfile: UserProfile = { uid: u.uid, level: 1, assessed: false };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
          setCurrentView('assessment');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleAssessmentComplete = async (level: number) => {
    if (!user || !profile) return;
    const updated = { ...profile, level, assessed: true };
    await setDoc(doc(db, 'users', user.uid), updated);
    setProfile(updated);
    setCurrentView('dashboard');
  };

  const startPlayer = (words: any[]) => {
    setPlayerWords(words);
    setCurrentView('player');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center text-teal-400 font-mono">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans relative overflow-x-hidden">
        {/* Animated Mesh Background Substitute (Static) */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/40 blur-[120px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-teal-900/30 blur-[120px]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40%] h-[40%] rounded-full bg-purple-900/20 blur-[120px]"></div>
        </div>
        <div className="relative z-10">
          <LoginView onLogin={handleLogin} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans selection:bg-teal-500/30 overflow-x-hidden relative">
      {/* Animated Mesh Background Substitute (Static) */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/40 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-teal-900/30 blur-[120px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40%] h-[40%] rounded-full bg-purple-900/20 blur-[120px]"></div>
      </div>

      <header className="backdrop-blur-xl bg-white/5 border-b border-white/10 relative z-10">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-teal-400 to-indigo-500 text-slate-900 flex items-center justify-center font-bold text-lg">
              E
            </div>
            <span className="font-semibold tracking-tight hover:text-teal-400 transition-colors cursor-pointer" onClick={() => setCurrentView('dashboard')}>EchoLingo</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowSettings(true)}
              className="text-slate-400 hover:text-slate-100 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={handleLogout}
              className="text-xs uppercase tracking-widest font-bold text-slate-400 hover:text-slate-100 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      
      <main className="max-w-md mx-auto relative z-10">
        {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
        {currentView === 'assessment' && (
          <AssessmentView onComplete={handleAssessmentComplete} />
        )}
        {currentView === 'dashboard' && profile && (
          <DashboardView profile={profile} onStartPlayer={startPlayer} onRetake={() => setCurrentView('assessment')} />
        )}
        {currentView === 'player' && (
          <PlayerView words={playerWords} onClose={() => setCurrentView('dashboard')} />
        )}
      </main>
    </div>
  );
}
