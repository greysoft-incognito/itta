/* Firebase initialization + typed data helpers for the conference site.
   All read/write logic lives here so pages stay declarative.

   Collections:
     registrations, one doc per attendee sign-up (public create, admin read)

   Config + rules the human must apply: see ../SETUP.md */

import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  writeBatch,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { firebaseConfig, isFirebaseConfigured } from './firebase.config.js';

// Guard: only initialize when real config is present. Keeps `npm run dev`
// working on a fresh clone (before keys are pasted) instead of crashing.
let app = null;
let db = null;
let auth = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

export { db, auth, isFirebaseConfigured };

const REGISTRATIONS = 'registrations';
// One doc per email / phone reserves that value, so the same person can't
// register twice. Not readable-as-a-list (only single `get`s), so no data
// leak. Requires the `reg_keys` rule in SETUP.md §4.
const REG_KEYS = 'reg_keys';

const emailKeyId = (email) => 'email_' + String(email).trim().toLowerCase();
const phoneKeyId = (phone) => 'phone_' + String(phone).replace(/\D/g, '');

/** Thrown when the email or phone is already registered. */
export class DuplicateRegistrationError extends Error {
  constructor() {
    super('already-registered');
    this.code = 'duplicate';
  }
}

/**
 * Persist one registration with the session slot the attendee chose, rejecting
 * duplicates (same email or phone). A reserved-keys collection enforces
 * uniqueness. If the reg_keys rule isn't applied yet, the dedup check degrades
 * gracefully (sign-ups still work, just without duplicate protection).
 *
 * @param {object} data validated form payload (includes sessionBatch)
 * @returns {Promise<{id: string, sessionBatch: string}>} new id + chosen slot
 * @throws {DuplicateRegistrationError} when the email or phone already exists
 */
export async function addRegistration(data) {
  if (!db) throw new Error('Firebase is not configured yet. See SETUP.md.');
  const eId = emailKeyId(data.email);
  const pId = phoneKeyId(data.phone);

  // Pre-check: is this email or phone already taken? (single-doc gets)
  try {
    const [eSnap, pSnap] = await Promise.all([
      getDoc(doc(db, REG_KEYS, eId)),
      getDoc(doc(db, REG_KEYS, pId)),
    ]);
    if (eSnap.exists() || pSnap.exists()) throw new DuplicateRegistrationError();
  } catch (err) {
    if (err instanceof DuplicateRegistrationError) throw err;
    // reg_keys not readable (rule not applied yet) — skip the check.
    // eslint-disable-next-line no-console
    console.warn('Duplicate pre-check skipped:', err?.code ?? err);
  }

  const regRef = doc(collection(db, REGISTRATIONS));
  const payload = { ...data, createdAt: serverTimestamp() };

  // Create the registration + reserve both keys atomically.
  const batch = writeBatch(db);
  batch.set(regRef, payload);
  batch.set(doc(db, REG_KEYS, eId), { registrationId: regRef.id, createdAt: serverTimestamp() });
  batch.set(doc(db, REG_KEYS, pId), { registrationId: regRef.id, createdAt: serverTimestamp() });
  try {
    await batch.commit();
  } catch (err) {
    // Key write denied. Either the reg_keys rule isn't in place, or a rare
    // race made the key an update. Don't block the sign-up — write the
    // registration on its own (base rules allow create).
    if (err?.code === 'permission-denied') {
      await setDoc(regRef, payload);
    } else {
      throw err;
    }
  }
  return { id: regRef.id, sessionBatch: data.sessionBatch };
}

/**
 * Fetch all registrations, newest first. Admin-only per Firestore rules.
 * @returns {Promise<Array<object>>}
 */
export async function fetchRegistrations() {
  if (!db) throw new Error('Firebase is not configured yet. See SETUP.md.');
  const q = query(collection(db, REGISTRATIONS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Admin sign-in (email/password). */
export function adminSignIn(email, password) {
  if (!auth) throw new Error('Firebase is not configured yet. See SETUP.md.');
  return signInWithEmailAndPassword(auth, email, password);
}

/** Admin sign-out. */
export function adminSignOut() {
  if (!auth) return Promise.resolve();
  return fbSignOut(auth);
}

/** Subscribe to auth state; returns an unsubscribe fn. */
export function watchAuth(cb) {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}
