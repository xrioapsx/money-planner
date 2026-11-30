import type { FirebaseOptions } from 'firebase/app';

/**
 * Paste your Firebase web app config here
 * (Firebase console → Project settings → General → Your apps → Web app → "SDK setup and configuration" → Config).
 *
 * These values are NOT secret — they are shipped to every browser anyway.
 * Your family's data is protected by the rules in `firestore.rules`, which only let family members read/write.
 *
 * While this is `null`, the app runs in local mode: data is saved only on the device.
 */
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyApm1PPoxPjSYgfM_0kf2dIK80DK3DpIFg',
  authDomain: 'money-planner-3167d.firebaseapp.com',
  projectId: 'money-planner-3167d',
  storageBucket: 'money-planner-3167d.firebasestorage.app',
  messagingSenderId: '180884814498',
  appId: '1:180884814498:web:656fc70e2ba2e8042235fb',
};
