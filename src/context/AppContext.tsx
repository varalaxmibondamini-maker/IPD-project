import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { config } from '../config/app';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { completeOnboarding, ensureStats, ensureUserProfile, updateProfile } from '../lib/repository';
import { isAdminEmail, isAllowedEmail } from '../lib/logic';
import type { CampusStats, UserDoc } from '../types';
import { Toast, useToast } from '../components/UI';

type Ctx = {
  user: User | null;
  profile: UserDoc | null;
  stats: CampusStats;
  loading: boolean;
  authError: string;
  configured: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  finishOnboarding: (department: string, year: string) => Promise<void>;
  editProfile: (data: { name?: string; department?: string; year?: string }) => Promise<void>;
  notify: (message: string, tone?: 'ok' | 'err') => void;
};
const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserDoc | null>(null);
  const [stats, setStats] = useState<CampusStats>({ totalCO2: 0, totalActions: 0, carpoolCO2: 0, wetWastePotentialCO2: 0 });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const { toast, setToast, notify } = useToast();
  const configured = isFirebaseConfigured();

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    const { auth, db } = getFirebase();
    ensureStats(db).catch(() => {});
    const unsub = onAuthStateChanged(auth, async (u) => {
      setLoading(true);
      if (!u) { setUser(null); setProfile(null); setLoading(false); return; }
      const email = u.email || '';
      if (!isAllowedEmail(email, config.allowedEmailDomain, config.allowedExtraEmails, config.adminEmails)) {
        setAuthError('This Google account is not allowed to sign in. Please use an allowed account or contact the campus coordinator.');
        await fbSignOut(auth);
        setLoading(false);
        return;
      }
      setAuthError('');
      setUser(u);
      try { await ensureUserProfile(db, u); } catch { /* rules may handle it */ }
      setLoading(false);
    });
    return unsub;
  }, [configured]);

  useEffect(() => {
    if (!user || !configured) return;
    const { db } = getFirebase();
    const unsubUser = onSnapshot(doc(db, 'users', user.uid), (s) => setProfile(s.exists() ? { id: s.id, ...s.data() } as UserDoc : null));
    const unsubStats = onSnapshot(doc(db, 'campusStats', 'global'), (s) => {
      if (s.exists()) setStats(s.data() as CampusStats);
    });
    return () => { unsubUser(); unsubStats(); };
  }, [user, configured]);

  const value = useMemo<Ctx>(() => ({
    user, profile, stats, loading, authError, configured,
    isAdmin: Boolean(profile && user && isAdminEmail(user.email || '', config.adminEmails)),
    signIn: async () => {
      setAuthError('');
      if (!configured) { setAuthError('The app is not configured yet. Add your Firebase values to .env.local to enable sign-in.'); return; }
      try {
        const { auth, googleProvider } = getFirebase();
        await signInWithPopup(auth, googleProvider);
      } catch {
        setAuthError('Sign-in was cancelled or is unavailable. Please try again.');
      }
    },
    signOut: async () => { if (configured) await fbSignOut(getFirebase().auth); },
    finishOnboarding: async (department, year) => {
      if (user) await completeOnboarding(getFirebase().db, user.uid, department, year);
    },
    editProfile: async (data) => { if (user) await updateProfile(getFirebase().db, user.uid, data); },
    notify,
  }), [user, profile, stats, loading, authError, configured, notify]);

  return <AppCtx.Provider value={value}>{children}{toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
