import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
// `getReactNativePersistence` only exists in Firebase's React Native build, which Metro picks on iOS/Android.
// @ts-ignore -- not present in the web type definitions
import { getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';

/** iOS/Android (Expo Go): keep the user signed in using AsyncStorage. */
export function createAuth(app: FirebaseApp): Auth {
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
