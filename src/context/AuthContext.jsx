import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/config.js';
import { defaultSettings, DEFAULT_CATEGORIES, ensureUserProfile, watchProfile } from '../firebase/db.js';

const AuthContext = createContext(null);

/**
 * Provides: user (Firebase user or null), profile (users/{uid} doc), settings (with defaults),
 * loading (true until we know whether someone is signed in).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1) Track sign-in state. Firebase restores the session from storage on refresh.
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) setProfile(null);
    });
  }, []);

  // 2) When signed in: make sure the profile exists, then listen to it live.
  useEffect(() => {
    if (!user) return undefined;
    let unsub = () => {};
    let cancelled = false;
    setProfileLoading(true);
    ensureUserProfile(user)
      .catch((err) => {
        console.error('[Mizan] Could not create profile', err);
        setError(err);
      })
      .finally(() => {
        if (cancelled) return;
        unsub = watchProfile(
          user.uid,
          (data) => {
            setProfile(data);
            setProfileLoading(false);
            // Email sign-up sets the display name a moment after the account is created.
            if (data && !data.displayName && user.displayName) {
              updateDoc(doc(db, 'users', user.uid), { displayName: user.displayName.slice(0, 100) }).catch(() => {});
            }
          },
          (err) => {
            console.error('[Mizan] Profile listener error', err);
            setError(err);
            setProfileLoading(false);
          },
        );
      });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [user]);

  const value = useMemo(() => {
    const settings = { ...defaultSettings(), ...(profile?.settings || {}) };
    return {
      user,
      profile,
      settings,
      categories: profile?.categories?.length ? profile.categories : DEFAULT_CATEGORIES,
      displayName: user?.displayName || profile?.displayName || user?.email?.split('@')[0] || 'Friend',
      loading: authLoading || (Boolean(user) && profileLoading && !profile),
      error,
    };
  }, [user, profile, authLoading, profileLoading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
