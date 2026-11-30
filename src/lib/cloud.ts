import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore';
import { DataStore, emptyData } from './store';
import type { AppData, Goal, Planned, Recurring, Transaction } from './types';

/**
 * Firestore layout (see firestore.rules):
 *   users/{uid}                          { householdId, email }
 *   invites/{CODE}                       { householdId }
 *   households/{hid}                     { name, members[], memberEmails{uid: email}, inviteCode }
 *   households/{hid}/transactions/{id}   one document per record
 *   households/{hid}/recurring/{id}      monthly bills
 *   households/{hid}/planned/{id}        estimates
 *   households/{hid}/goals/{id}          savings goals (contributions inside)
 *   households/{hid}/meta/main           { budgets, settings }
 */

const COLLECTIONS = ['transactions', 'recurring', 'planned', 'goals'] as const;
type CollectionName = (typeof COLLECTIONS)[number];

export interface Household {
  id: string;
  name: string;
  members: string[];
  memberEmails: Record<string, string>;
  inviteCode: string;
}

export interface CloudUser {
  uid: string;
  email: string | null;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid typos

function makeInviteCode(): string {
  let code = '';
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}

export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function getUserHouseholdId(db: Firestore, uid: string): Promise<string | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return (snap.exists() && (snap.data().householdId as string)) || null;
}

/** Creates a new family book with the user as its first member; optionally uploads existing data. */
export async function createHousehold(db: Firestore, user: CloudUser, name: string, initial?: AppData): Promise<string> {
  const ref = doc(collection(db, 'households'));
  const inviteCode = makeInviteCode();
  const batch = writeBatch(db);
  batch.set(ref, {
    name,
    members: [user.uid],
    memberEmails: { [user.uid]: user.email ?? '' },
    inviteCode,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'invites', inviteCode), { householdId: ref.id });
  batch.set(doc(db, 'users', user.uid), { householdId: ref.id, email: user.email ?? '' });
  await batch.commit();
  if (initial) await writeDiff(db, ref.id, emptyData(), initial);
  return ref.id;
}

/** Joins an existing family book using its invite code. */
export async function joinHousehold(db: Firestore, user: CloudUser, rawCode: string): Promise<string> {
  const code = normalizeCode(rawCode);
  const invite = await getDoc(doc(db, 'invites', code));
  if (!invite.exists()) throw new Error('No family book found with that code. Check the code and try again.');
  const householdId = invite.data().householdId as string;
  // One atomic write: proof of knowing the code + adding ourselves (see firestore.rules).
  const batch = writeBatch(db);
  batch.set(doc(db, 'invites', code, 'joins', user.uid), { at: serverTimestamp() });
  batch.update(doc(db, 'households', householdId), {
    members: arrayUnion(user.uid),
    [`memberEmails.${user.uid}`]: user.email ?? '',
  });
  batch.set(doc(db, 'users', user.uid), { householdId, email: user.email ?? '' });
  await batch.commit();
  return householdId;
}

function normalizeItem(col: CollectionName, raw: Record<string, unknown>) {
  if (col === 'recurring') return { active: true, ...raw, paid: (raw.paid as object) ?? {} } as Recurring;
  if (col === 'goals') return { ...raw, contributions: (raw.contributions as unknown[]) ?? [] } as Goal;
  if (col === 'planned') return raw as unknown as Planned;
  return raw as unknown as Transaction;
}

/** Live-syncs a family book into the store. Returns an unsubscribe function. */
export function subscribeHousehold(
  db: Firestore,
  householdId: string,
  store: DataStore,
  onHousehold: (h: Household | null) => void,
  onError: (e: Error) => void,
): () => void {
  const waiting = new Set<string>([...COLLECTIONS, 'meta']);
  const arrived = (key: string) => {
    waiting.delete(key);
    return waiting.size === 0;
  };
  const base = doc(db, 'households', householdId);

  const unsubs = [
    onSnapshot(
      base,
      (s) => onHousehold(s.exists() ? ({ id: s.id, ...s.data() } as Household) : null),
      onError,
    ),
    ...COLLECTIONS.map((col) =>
      onSnapshot(
        collection(base, col),
        (snap) => {
          const items = snap.docs.map((d) => normalizeItem(col, { ...d.data(), id: d.id }));
          store.receive({ [col]: items } as Partial<AppData>, arrived(col) || store.getState().loaded);
        },
        onError,
      ),
    ),
    onSnapshot(
      doc(base, 'meta', 'main'),
      (s) => {
        const m = s.data() ?? {};
        store.receive(
          { budgets: m.budgets ?? {}, settings: { openingBalance: Number(m.settings?.openingBalance) || 0 } },
          arrived('meta') || store.getState().loaded,
        );
      },
      onError,
    ),
  ];
  return () => unsubs.forEach((u) => u());
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Writes only the documents that changed between `prev` and `next`. */
export async function writeDiff(db: Firestore, householdId: string, prev: AppData, next: AppData): Promise<void> {
  const base = doc(db, 'households', householdId);
  const ops: ((b: WriteBatch) => void)[] = [];

  for (const col of COLLECTIONS) {
    const before = new Map<string, { id: string }>(prev[col].map((x) => [x.id, x]));
    const nextIds = new Set<string>();
    for (const item of next[col] as { id: string }[]) {
      nextIds.add(item.id);
      if (!same(before.get(item.id), item)) {
        const { id, ...rest } = item;
        ops.push((b) => b.set(doc(base, col, id), rest));
      }
    }
    for (const id of before.keys()) {
      if (!nextIds.has(id)) ops.push((b) => b.delete(doc(base, col, id)));
    }
  }
  if (!same(prev.budgets, next.budgets) || !same(prev.settings, next.settings)) {
    ops.push((b) => b.set(doc(base, 'meta', 'main'), { budgets: next.budgets, settings: next.settings }));
  }

  // Firestore allows 500 writes per batch.
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    ops.slice(i, i + 400).forEach((op) => op(batch));
    await batch.commit();
  }
}

export function createCloudStore(db: Firestore, householdId: string, onError: (e: Error) => void): DataStore {
  return new DataStore((prev, next) => {
    writeDiff(db, householdId, prev, next).catch(onError);
  });
}
