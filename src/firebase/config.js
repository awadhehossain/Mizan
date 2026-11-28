/**
 * Firebase initialisation.
 *
 * The web config is read from VITE_ environment variables (see .env.example).
 * It is not a secret — anyone can see it in the browser — but keeping it out of
 * Git keeps environments separate. Real protection comes from firestore.rules.
 */
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** False until the .env file (or Vercel env vars) are filled in. The app shows setup help instead of crashing. */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Offline persistence: deeds logged without internet are saved locally and synced later.
  // Falls back to memory cache where IndexedDB isn't available (e.g. some private windows).
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (err) {
    console.warn('[Mizan] Offline persistence unavailable, using memory cache.', err);
    db = initializeFirestore(app, { localCache: memoryLocalCache() });
  }
}

export { app, auth, db };
