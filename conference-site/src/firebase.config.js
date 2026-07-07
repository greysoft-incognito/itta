/* ════════════════════════════════════════════════════════════════════════
   FIREBASE CONFIG, HUMAN ACTION REQUIRED
   ────────────────────────────────────────────────────────────────────────
   Every value below is a PLACEHOLDER. Replace each "PASTE_..._HERE" string
   with the real value from your Firebase project:

     Firebase Console → Project settings (gear icon) → "Your apps" →
     Web app → "SDK setup and configuration" → Config.

   Do NOT commit real keys to a public repo if this project ever goes public.
   (A Firebase web apiKey is not a secret in the traditional sense, it only
   identifies the project, but your Firestore SECURITY RULES are what
   actually protect the data. See SETUP.md for the required rules.)

   Full step-by-step: ../SETUP.md
   ════════════════════════════════════════════════════════════════════════ */

export const firebaseConfig = {
  apiKey: 'AIzaSyDCTZ9J_q2amDGSyuI1C1GbfZ_sFTIE6wc',
  authDomain: 'itta-conference.firebaseapp.com',
  projectId: 'itta-conference',
  storageBucket: 'itta-conference.firebasestorage.app',
  messagingSenderId: '312282088431',
  appId: '1:312282088431:web:171f3898639f2f92182c1a',
  measurementId: "G-8KMSTBQJ67"
};

// Flips to false while the placeholders above are still in place, so the UI
// can show a friendly "not configured yet" state instead of throwing. Once
// you paste real values this becomes true automatically.
export const isFirebaseConfigured = !Object.values(firebaseConfig).some(
  (v) => typeof v === 'string' && v.includes('PASTE_'),
);
