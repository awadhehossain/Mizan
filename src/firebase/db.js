/**
 * All Firestore reads/writes live here, so components never touch the SDK directly.
 *
 * Layout:
 *   users/{uid}                 profile + settings + categories
 *   users/{uid}/deeds/{id}      every logged deed
 *   users/{uid}/goals/{period}  one goal per period (doc id = 'daily' | 'weekly' | 'monthly' | 'yearly')
 *   users/{uid}/presets/{id}    the user's quick-add suggestions
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db } from './config.js';
import { detectTimezone, isDateKey, PERIODS } from '../lib/dates.js';
import presetDeeds from '../data/presetDeeds.json';

export const DEFAULT_CATEGORIES = ['Worship', 'Family', 'Charity', 'Character', 'Speech', 'Knowledge', 'Health', 'Time', 'Other'];

export const DEFAULT_GOALS = {
  daily: { targetGood: 10, badLimit: 3, active: true },
  weekly: { targetGood: 60, badLimit: 15, active: true },
  monthly: { targetGood: 250, badLimit: 60, active: false },
  yearly: { targetGood: 3000, badLimit: 700, active: false },
};

export function defaultSettings() {
  return { theme: 'dark', weekStart: 6, timezone: detectTimezone(), faceDrivenBy: 'daily' };
}

const userRef = (uid) => doc(db, 'users', uid);
const deedsCol = (uid) => collection(db, 'users', uid, 'deeds');
const goalsCol = (uid) => collection(db, 'users', uid, 'goals');
const presetsCol = (uid) => collection(db, 'users', uid, 'presets');

// 'estimate' fills pending serverTimestamp() fields with the local time instead of null,
// so freshly added deeds (and Undo) always have a real Timestamp to work with.
const withId = (snap) => ({ id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) });

// ---------------------------------------------------------------- profile

// One in-flight setup per user. React StrictMode (and sign-up) can trigger this twice at
// the same moment — without the cache both calls would create the profile.
const ensureCache = new Map();

/** Creates the profile, default goals and presets the first time a user signs in. */
export function ensureUserProfile(user) {
  if (!ensureCache.has(user.uid)) {
    const task = createProfileIfMissing(user).catch((err) => {
      ensureCache.delete(user.uid); // allow a retry after a failure
      throw err;
    });
    ensureCache.set(user.uid, task);
  }
  return ensureCache.get(user.uid);
}

async function createProfileIfMissing(user) {
  const ref = userRef(user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;

  const batch = writeBatch(db);
  batch.set(ref, {
    displayName: (user.displayName || '').slice(0, 100),
    email: (user.email || '').slice(0, 200),
    photoURL: (user.photoURL || '').slice(0, 2000),
    createdAt: serverTimestamp(),
    settings: defaultSettings(),
    categories: DEFAULT_CATEGORIES,
  });
  for (const period of PERIODS) {
    batch.set(doc(goalsCol(user.uid), period), { period, ...DEFAULT_GOALS[period], createdAt: serverTimestamp() });
  }
  // Fixed ids ("preset-01"…) make seeding idempotent: running it twice can't duplicate presets.
  presetDeeds.forEach((p, i) => {
    batch.set(doc(presetsCol(user.uid), `preset-${String(i + 1).padStart(2, '0')}`), sanitizePreset(p));
  });
  await batch.commit();
}

export function updateDisplayName(uid, name) {
  return updateDoc(userRef(uid), { displayName: String(name || '').trim().slice(0, 100) });
}

export function watchProfile(uid, onData, onError) {
  return onSnapshot(userRef(uid), (snap) => onData(snap.exists() ? snap.data() : null), onError);
}

/** Partial settings update, e.g. updateSettings(uid, { theme: 'light' }). */
export function updateSettings(uid, partial) {
  const patch = {};
  for (const [k, v] of Object.entries(partial)) patch[`settings.${k}`] = v;
  return updateDoc(userRef(uid), patch);
}

export function updateCategories(uid, categories) {
  const clean = [...new Set(categories.map((c) => String(c).trim().slice(0, 40)).filter(Boolean))].slice(0, 40);
  return updateDoc(userRef(uid), { categories: clean });
}

// ---------------------------------------------------------------- deeds

function sanitizeDeed(input) {
  const points = Math.round(Number(input.points));
  if (!isDateKey(input.dateKey)) throw new Error('Invalid date');
  return {
    type: input.type === 'bad' ? 'bad' : 'good',
    title: String(input.title || '').trim().slice(0, 100) || 'Untitled',
    category: String(input.category || 'Other').trim().slice(0, 40) || 'Other',
    points: Math.min(5, Math.max(1, Number.isFinite(points) ? points : 1)),
    note: String(input.note || '').trim().slice(0, 500),
    dateKey: input.dateKey,
  };
}

/** Live list of deeds with start ≤ dateKey ≤ end, newest day first. */
export function watchDeedsRange(uid, start, end, onData, onError) {
  const q = query(deedsCol(uid), where('dateKey', '>=', start), where('dateKey', '<=', end), orderBy('dateKey', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId)), onError);
}

/** One-time read (used by Reports, which doesn't need live updates). */
export async function fetchDeedsRange(uid, start, end) {
  const q = query(deedsCol(uid), where('dateKey', '>=', start), where('dateKey', '<=', end), orderBy('dateKey', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(withId);
}

/**
 * Adds a deed. The id is generated on the client, so it's available immediately
 * (for "Undo") even when offline — the write itself syncs whenever the network allows.
 * Returns { id, promise }.
 */
export function addDeed(uid, input) {
  const ref = doc(deedsCol(uid));
  const promise = setDoc(ref, { ...sanitizeDeed(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return { id: ref.id, promise };
}

export function updateDeed(uid, id, input) {
  return updateDoc(doc(deedsCol(uid), id), { ...sanitizeDeed(input), updatedAt: serverTimestamp() });
}

export function deleteDeed(uid, id) {
  return deleteDoc(doc(deedsCol(uid), id));
}

/** Puts a just-deleted deed back with its original id and createdAt (used by "Undo"). */
export function restoreDeed(uid, deed) {
  const createdAt = deed.createdAt instanceof Timestamp ? deed.createdAt : serverTimestamp();
  return setDoc(doc(deedsCol(uid), deed.id), { ...sanitizeDeed(deed), createdAt, updatedAt: serverTimestamp() });
}

// ---------------------------------------------------------------- goals

export function watchGoals(uid, onData, onError) {
  return onSnapshot(
    goalsCol(uid),
    (snap) => {
      const goals = {};
      snap.docs.forEach((d) => (goals[d.id] = withId(d)));
      onData(goals);
    },
    onError,
  );
}

export function saveGoal(uid, period, { targetGood, badLimit, active }, existing) {
  return setDoc(doc(goalsCol(uid), period), {
    period,
    targetGood: Math.max(1, Math.round(Number(targetGood) || 1)),
    badLimit: Math.max(0, Math.round(Number(badLimit) || 0)),
    active: Boolean(active),
    createdAt: existing?.createdAt instanceof Timestamp ? existing.createdAt : serverTimestamp(),
  });
}

// ---------------------------------------------------------------- presets

function sanitizePreset(p) {
  const points = Math.round(Number(p.points));
  return {
    type: p.type === 'bad' ? 'bad' : 'good',
    title: String(p.title || '').trim().slice(0, 100) || 'Untitled',
    category: String(p.category || 'Other').trim().slice(0, 40) || 'Other',
    points: Math.min(5, Math.max(1, Number.isFinite(points) ? points : 1)),
  };
}

export function watchPresets(uid, onData, onError) {
  return onSnapshot(
    presetsCol(uid),
    (snap) => onData(snap.docs.map(withId).sort((a, b) => a.title.localeCompare(b.title))),
    onError,
  );
}

export const addPreset = (uid, p) => addDoc(presetsCol(uid), sanitizePreset(p));
export const updatePreset = (uid, id, p) => setDoc(doc(presetsCol(uid), id), sanitizePreset(p));
export const deletePreset = (uid, id) => deleteDoc(doc(presetsCol(uid), id));

// ---------------------------------------------------------------- export / delete everything

function toPlain(value) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(toPlain);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toPlain(v)]));
  }
  return value;
}

export async function exportAllData(uid) {
  const [profile, deeds, goals, presets] = await Promise.all([
    getDoc(userRef(uid)),
    getDocs(deedsCol(uid)),
    getDocs(goalsCol(uid)),
    getDocs(presetsCol(uid)),
  ]);
  return toPlain({
    exportedAt: new Date(),
    profile: profile.exists() ? profile.data() : null,
    goals: goals.docs.map(withId),
    presets: presets.docs.map(withId),
    deeds: deeds.docs.map(withId),
  });
}

/** Deletes every document the user owns (in batches of 400 — Firestore allows 500 per batch). */
export async function deleteAllUserData(uid) {
  for (const col of [deedsCol(uid), goalsCol(uid), presetsCol(uid)]) {
    const snap = await getDocs(col);
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(userRef(uid));
}
