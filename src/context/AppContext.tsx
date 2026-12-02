import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { TRANSLATIONS } from '../i18n/translations';
import type { CurrencyCode, LanguageCode, UserPrivateInfo, UserProfile } from '../types/hub';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface RealtimeEvent {
  type: 'order:status' | 'sms:received' | 'sms:status' | 'call:event' | 'notification:new';
  payload: Record<string, unknown>;
  timestamp: string;
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  getIdToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  currency: CurrencyCode;
  setCurrency: (curr: CurrencyCode) => void;
  t: (typeof TRANSLATIONS)['en'];
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  wsConnected: boolean;
  lastRealtimeEvent: RealtimeEvent | null;
  refreshProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const BOOTSTRAPPED_ADMIN_EMAIL = 'sevenjoel326@gmail.com';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState<RealtimeEvent | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const idTokenRef = useRef<string | null>(null);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = TRANSLATIONS[language].dir;
    document.documentElement.lang = language;
  }, [language]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const syncUserRecords = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'info');
    const subRef = doc(db, 'subscriptions', firebaseUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Global User',
          role: 'customer',
          planId: 'free',
          verificationStatus: 'not_submitted',
          preferredLanguage: 'en',
          preferredCurrency: 'USD',
          suspended: false,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);

        await setDoc(privateRef, {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          twoFactorEnabled: false,
          updatedAt: serverTimestamp(),
        });
        setPrivateInfo({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          twoFactorEnabled: false,
        });

        await setDoc(subRef, {
          ownerId: firebaseUser.uid,
          planId: 'free',
          status: 'active',
          billingCycle: 'monthly',
          monthlyPrice: 0,
          renewsAt: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
          cancelAtPeriodEnd: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data() as UserProfile;
        setProfile(data);
        if (data.preferredLanguage && TRANSLATIONS[data.preferredLanguage]) {
          setLanguageState(data.preferredLanguage);
        }
        if (data.preferredCurrency) {
          setCurrencyState(data.preferredCurrency);
        }
        const privSnap = await getDoc(privateRef);
        if (privSnap.exists()) {
          setPrivateInfo(privSnap.data() as UserPrivateInfo);
        }
      }

      // Check admin authorization
      if (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified) {
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await syncUserRecords(user);
    }
  }, [user, syncUserRecords]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        idTokenRef.current = await firebaseUser.getIdToken();
        await syncUserRecords(firebaseUser);
      } else {
        idTokenRef.current = null;
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [syncUserRecords]);

  // Real-time WebSocket connection for authenticated users
  useEffect(() => {
    if (!user || !user.emailVerified) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      return;
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      if (cancelled) return;
      const token = await user.getIdToken();
      idTokenRef.current = token;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'auth', token }));
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as { type: string; payload?: Record<string, unknown>; timestamp?: string };
          if (msg.type === 'connected') {
            setWsConnected(true);
          } else if (msg.payload) {
            setLastRealtimeEvent({
              type: msg.type as RealtimeEvent['type'],
              payload: msg.payload,
              timestamp: msg.timestamp || new Date().toISOString(),
            });
          }
        } catch {
          // ignore malformed frame
        }
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      };
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [user]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    idTokenRef.current = token;
    return token;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      pushToast({
        type: 'success',
        title: 'Signed in',
        description: `Welcome, ${result.user.displayName || result.user.email}`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Sign-in cancelled or failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
      throw err;
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    pushToast({ type: 'info', title: 'Signed out of Global Number Hub' });
    navigate('/');
  }, [navigate, pushToast]);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      setLanguageState(lang);
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            preferredLanguage: lang,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // non-blocking preference sync
        }
      }
    },
    [user]
  );

  const setCurrency = useCallback(
    async (curr: CurrencyCode) => {
      setCurrencyState(curr);
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            preferredCurrency: curr,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // non-blocking preference sync
        }
      }
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        authReady,
        profile,
        privateInfo,
        isAdmin,
        getIdToken,
        signInWithGoogle,
        logout,
        theme,
        toggleTheme,
        language,
        setLanguage,
        currency,
        setCurrency,
        t: TRANSLATIONS[language],
        toasts,
        pushToast,
        dismissToast,
        wsConnected,
        lastRealtimeEvent,
        refreshProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
