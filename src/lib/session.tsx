import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createCloudStore, getUserHouseholdId, subscribeHousehold, type Household } from './cloud';
import { firebase } from './firebase';
import { createLocalStore, type DataStore } from './store';

export type SessionStatus = 'loading' | 'signedOut' | 'needsFamily' | 'ready' | 'error';

interface Session {
  mode: 'local' | 'cloud';
  status: SessionStatus;
  user: User | null;
  household: Household | null;
  store: DataStore | null;
  error: string | null;
  /** Called after creating or joining a family book. */
  setHouseholdId: (id: string) => void;
  signOut: () => Promise<void>;
  retry: () => void;
}

const SessionContext = createContext<Session | null>(null);

function describe(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  if (code === 'permission-denied') return 'You do not have access to this family book.';
  if (code === 'unavailable') return 'No internet connection. Connect and try again.';
  return e instanceof Error ? e.message : String(e);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const fb = firebase;
  const [localStore] = useState(() => (fb ? null : createLocalStore()));

  // undefined = still checking
  const [user, setUser] = useState<User | null | undefined>(fb ? undefined : null);
  // Tagged with the uid it belongs to, so a different sign-in never sees a stale value.
  const [lookup, setLookup] = useState<{ uid: string; householdId: string | null; attempt: number } | null>(null);
  const [lookupError, setLookupError] = useState<{ uid: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [household, setHousehold] = useState<Household | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => (fb ? onAuthStateChanged(fb.auth, (u) => setUser(u)) : undefined), [fb]);

  useEffect(() => {
    if (!fb || !user) return;
    let cancelled = false;
    getUserHouseholdId(fb.db, user.uid)
      .then((householdId) => {
        if (!cancelled) setLookup({ uid: user.uid, householdId, attempt });
      })
      .catch((e) => {
        if (!cancelled) setLookupError({ uid: user.uid, message: describe(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [fb, user, attempt]);

  const householdId = user && lookup?.uid === user.uid ? lookup.householdId : undefined;

  const cloudStore = useMemo(
    () => (fb && householdId ? createCloudStore(fb.db, householdId, (e) => setSyncError(describe(e))) : null),
    [fb, householdId],
  );

  useEffect(() => {
    if (!fb || !householdId || !cloudStore) return;
    return subscribeHousehold(fb.db, householdId, cloudStore, setHousehold, (e) => setSyncError(describe(e)));
  }, [fb, householdId, cloudStore]);

  const setHouseholdId = useCallback(
    (id: string) => {
      if (user) setLookup({ uid: user.uid, householdId: id, attempt });
    },
    [user, attempt],
  );

  const signOut = useCallback(async () => {
    if (fb) await fbSignOut(fb.auth);
  }, [fb]);

  const retry = useCallback(() => {
    setLookupError(null);
    setSyncError(null);
    setAttempt((a) => a + 1);
  }, []);

  const value = useMemo<Session>(() => {
    const common = { setHouseholdId, signOut, retry };
    if (!fb) {
      return { mode: 'local', status: 'ready', user: null, household: null, store: localStore, error: null, ...common };
    }
    const err = (user && lookupError?.uid === user.uid ? lookupError.message : null) ?? syncError;
    let status: SessionStatus;
    if (user === undefined) status = 'loading';
    else if (user === null) status = 'signedOut';
    else if (householdId === undefined) status = err ? 'error' : 'loading';
    else if (householdId === null) status = 'needsFamily';
    else status = 'ready';
    return {
      mode: 'cloud',
      status,
      user: user ?? null,
      household: household?.id === householdId ? household : null,
      store: cloudStore,
      error: err,
      ...common,
    };
  }, [fb, localStore, user, lookupError, syncError, householdId, household, cloudStore, setHouseholdId, signOut, retry]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
