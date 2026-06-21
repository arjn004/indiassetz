/**
 * Firebase initialization.
 *
 * Reads config from Vite env vars (`VITE_FIREBASE_*`, see `.env.example`). When
 * the config is present, a Firebase Storage instance is created and used for
 * real uploads of any size. When it's missing, {@link isFirebaseConfigured} is
 * false and the upload service falls back to a local simulation so the app still
 * runs out of the box.
 */
import { initializeApp } from 'firebase/app'
import { getStorage } from 'firebase/storage'
import type { FirebaseStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** True when the minimum Firebase Storage config is available. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.storageBucket,
)

let storage: FirebaseStorage | null = null

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig)
  storage = getStorage(app)
}

export { storage }
