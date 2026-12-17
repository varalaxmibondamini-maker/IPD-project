import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Public web config (safe to ship in the browser). Secrets are server-side only.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCw5OWU_Cwv6RMq6dP9gr0pOoExwUeMHLc',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'green-campus-60138.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'green-campus-60138',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'green-campus-60138.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '910682629228',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:910682629228:web:9bad2ac891607b6a67a449',
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;
const googleProvider = new GoogleAuthProvider();

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebase() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured.');
  }
  if (!app) app = initializeApp(firebaseConfig);
  if (!auth) auth = getAuth(app);
  if (!db) db = getFirestore(app);
  return { app, auth: auth!, db: db!, googleProvider };
}

export { googleProvider };
