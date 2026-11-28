/** Thin wrappers around Firebase Auth with friendly error messages. */
import {
  GoogleAuthProvider,
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './config.js';
import { ensureUserProfile, updateDisplayName } from './db.js';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    // Some mobile browsers block popups — fall back to a full-page redirect.
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      return signInWithRedirect(auth, googleProvider);
    }
    throw err;
  }
}

export async function signUpWithEmail({ name, email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(cred.user, { displayName: name });
    // The profile doc may already have been created (with an empty name) by AuthContext —
    // wait for that, then store the name.
    await ensureUserProfile(cred.user);
    await updateDisplayName(cred.user.uid, name);
  }
  return cred;
}

export function signInWithEmail({ email, password }) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

export function logOut() {
  return signOut(auth);
}

export function usesPasswordProvider(user) {
  return Boolean(user?.providerData?.some((p) => p.providerId === 'password'));
}

/** Firebase requires a recent login before deleting an account. */
export async function reauthenticate(user, password) {
  if (usesPasswordProvider(user)) {
    const cred = EmailAuthProvider.credential(user.email, password);
    return reauthenticateWithCredential(user, cred);
  }
  return reauthenticateWithPopup(user, googleProvider);
}

export function deleteAuthUser(user) {
  return deleteUser(user);
}

const MESSAGES = {
  'auth/invalid-email': 'That email address doesn’t look right.',
  'auth/missing-password': 'Please enter your password.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
  'auth/cancelled-popup-request': 'The sign-in window was closed before finishing.',
  'auth/network-request-failed': 'Network error — check your connection.',
  'auth/unauthorized-domain':
    'This domain is not authorised in Firebase. Add it under Authentication → Settings → Authorized domains.',
  'auth/requires-recent-login': 'Please confirm your identity again to continue.',
};

export function authErrorMessage(err) {
  return MESSAGES[err?.code] || err?.message || 'Something went wrong. Please try again.';
}
