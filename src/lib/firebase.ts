import { initializeApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import { createAuth } from './firebaseAuth';
import { firebaseConfig } from './firebaseConfig';

export interface FirebaseHandles {
  auth: Auth;
  db: Firestore;
}

function init(): FirebaseHandles | null {
  if (!firebaseConfig) return null;
  const app = initializeApp(firebaseConfig);
  const db = initializeFirestore(app, {
    // Firestore rejects `undefined` values; our objects use optional fields (e.g. Planned.txId).
    ignoreUndefinedProperties: true,
    // On the web, keep an offline copy so the app opens and works without internet and syncs later.
    ...(Platform.OS === 'web' ? { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) } : {}),
  });
  return { auth: createAuth(app), db };
}

/** `null` when no Firebase config is set — the app then runs in local (this-device-only) mode. */
export const firebase = init();
