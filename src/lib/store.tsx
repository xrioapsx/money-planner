import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { dayInMonth, monthKey, todayISO, uid } from './format';
import type { AppData, Goal, Planned, Recurring, Settings, Transaction } from './types';

const STORAGE_KEY = 'money-planner/data/v1';

export const emptyData = (): AppData => ({
  version: 1,
  transactions: [],
  recurring: [],
  planned: [],
  goals: [],
  budgets: {},
  settings: { openingBalance: 0 },
});

/** Coerce anything loaded from storage or a backup file into valid AppData. Throws if unusable. */
export function normalizeData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Not a Money Planner backup');
  const r = raw as Partial<AppData>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  if (!Array.isArray(r.transactions) && !Array.isArray(r.goals) && !Array.isArray(r.recurring)) {
    throw new Error('Not a Money Planner backup');
  }
  return {
    version: 1,
    transactions: arr<Transaction>(r.transactions).filter((t) => t && t.id && t.date && typeof t.amount === 'number'),
    recurring: arr<Recurring>(r.recurring).map((x) => ({ ...x, paid: x.paid ?? {}, active: x.active ?? true })),
    planned: arr<Planned>(r.planned),
    goals: arr<Goal>(r.goals).map((g) => ({ ...g, contributions: g.contributions ?? [] })),
    budgets: r.budgets && typeof r.budgets === 'object' ? r.budgets : {},
    settings: { openingBalance: Number(r.settings?.openingBalance) || 0 },
  };
}

type WithOptionalId<T extends { id: string }> = Omit<T, 'id'> & { id?: string };

function upsert<T extends { id: string }>(list: T[], item: WithOptionalId<T>): T[] {
  if (item.id && list.some((x) => x.id === item.id)) {
    return list.map((x) => (x.id === item.id ? ({ ...x, ...item } as T) : x));
  }
  return [...list, { ...item, id: item.id ?? uid() } as T];
}

function makeActions(update: (fn: (d: AppData) => AppData) => void) {
  return {
    saveTransaction: (tx: WithOptionalId<Transaction>) => update((d) => ({ ...d, transactions: upsert(d.transactions, tx) })),

    deleteTransaction: (id: string) =>
      update((d) => ({
        ...d,
        transactions: d.transactions.filter((t) => t.id !== id),
        // A deleted transaction un-marks any bill/estimate it settled.
        recurring: d.recurring.map((r) => ({
          ...r,
          paid: Object.fromEntries(Object.entries(r.paid).filter(([, txId]) => txId !== id)),
        })),
        planned: d.planned.map((p) => (p.txId === id ? { ...p, txId: undefined } : p)),
      })),

    saveRecurring: (r: WithOptionalId<Recurring>) => update((d) => ({ ...d, recurring: upsert(d.recurring, r) })),
    deleteRecurring: (id: string) => update((d) => ({ ...d, recurring: d.recurring.filter((r) => r.id !== id) })),

    /** Mark a bill paid for a month (records an expense) or undo it (removes that expense). */
    toggleRecurringPaid: (id: string, month: string, date: string = todayISO()) =>
      update((d) => {
        const bill = d.recurring.find((r) => r.id === id);
        if (!bill) return d;
        const existingTx = bill.paid[month];
        if (existingTx) {
          const { [month]: _removed, ...rest } = bill.paid;
          return {
            ...d,
            transactions: d.transactions.filter((t) => t.id !== existingTx),
            recurring: d.recurring.map((r) => (r.id === id ? { ...r, paid: rest } : r)),
          };
        }
        // Record the payment inside the bill's month so it counts toward that month's summary.
        const txDate = monthKey(date) === month ? date : dayInMonth(month, bill.dayOfMonth);
        const tx: Transaction = { id: uid(), type: 'expense', amount: bill.amount, category: bill.category, note: bill.name, date: txDate };
        return {
          ...d,
          transactions: [...d.transactions, tx],
          recurring: d.recurring.map((r) => (r.id === id ? { ...r, paid: { ...r.paid, [month]: tx.id } } : r)),
        };
      }),

    savePlanned: (p: WithOptionalId<Planned>) => update((d) => ({ ...d, planned: upsert(d.planned, p) })),
    deletePlanned: (id: string) => update((d) => ({ ...d, planned: d.planned.filter((p) => p.id !== id) })),

    /** Turn an estimate into a real transaction (received / paid), or undo that. */
    togglePlannedDone: (id: string, date: string = todayISO()) =>
      update((d) => {
        const p = d.planned.find((x) => x.id === id);
        if (!p) return d;
        if (p.txId) {
          return {
            ...d,
            transactions: d.transactions.filter((t) => t.id !== p.txId),
            planned: d.planned.map((x) => (x.id === id ? { ...x, txId: undefined } : x)),
          };
        }
        const tx: Transaction = { id: uid(), type: p.type, amount: p.amount, category: p.category, note: p.name, date };
        return {
          ...d,
          transactions: [...d.transactions, tx],
          planned: d.planned.map((x) => (x.id === id ? { ...x, txId: tx.id } : x)),
        };
      }),

    saveGoal: (g: WithOptionalId<Goal>) => update((d) => ({ ...d, goals: upsert(d.goals, g) })),
    deleteGoal: (id: string) => update((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),
    addContribution: (goalId: string, amount: number, date: string = todayISO(), note?: string) =>
      update((d) => ({
        ...d,
        goals: d.goals.map((g) =>
          g.id === goalId ? { ...g, contributions: [...g.contributions, { id: uid(), amount, date, note }] } : g,
        ),
      })),
    deleteContribution: (goalId: string, cid: string) =>
      update((d) => ({
        ...d,
        goals: d.goals.map((g) => (g.id === goalId ? { ...g, contributions: g.contributions.filter((c) => c.id !== cid) } : g)),
      })),

    setBudget: (category: string, limit: number) =>
      update((d) => {
        const budgets = { ...d.budgets };
        if (limit > 0) budgets[category] = limit;
        else delete budgets[category];
        return { ...d, budgets };
      }),

    setSettings: (s: Partial<Settings>) => update((d) => ({ ...d, settings: { ...d.settings, ...s } })),
    replaceAll: (data: AppData) => update(() => data),
    resetAll: () => update(() => emptyData()),
  };
}

export type Actions = ReturnType<typeof makeActions>;

/**
 * Holds the app data outside React so changes can be persisted with both the old and new value
 * (the cloud backend writes only what changed).
 */
export class DataStore {
  private state: { data: AppData; loaded: boolean };
  private listeners = new Set<() => void>();

  constructor(
    private persist: (prev: AppData, next: AppData) => void,
    data: AppData = emptyData(),
    loaded = false,
  ) {
    this.state = { data, loaded };
  }

  getState = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    this.listeners.forEach((l) => l());
  }

  /** A change made by the user: shown immediately, then persisted. */
  update = (fn: (d: AppData) => AppData) => {
    const prev = this.state.data;
    const next = fn(prev);
    if (next === prev) return;
    this.state = { ...this.state, data: next };
    this.emit();
    this.persist(prev, next);
  };

  /** Data that arrived from storage / the cloud. Not persisted again. */
  receive = (patch: Partial<AppData>, loaded = this.state.loaded) => {
    this.state = { data: { ...this.state.data, ...patch }, loaded };
    this.emit();
  };
}

/** Data saved on this device only (local mode, and the source for the first cloud upload). */
export async function readLocalData(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? normalizeData(JSON.parse(raw)) : null;
}

export function hasAnyData(d: AppData | null): d is AppData {
  return !!d && (d.transactions.length > 0 || d.recurring.length > 0 || d.planned.length > 0 || d.goals.length > 0);
}

export function createLocalStore(): DataStore {
  const store = new DataStore((_prev, next) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((e) => console.warn('Failed to save data', e));
  });
  readLocalData()
    .then((d) => store.receive(d ?? {}, true))
    .catch((e) => {
      console.warn('Failed to load data', e);
      store.receive({}, true);
    });
  return store;
}

const StoreContext = createContext<{ data: AppData; loaded: boolean; actions: Actions } | null>(null);

export function StoreProvider({ store, children }: { store: DataStore; children: ReactNode }) {
  const { data, loaded } = useSyncExternalStore(store.subscribe, store.getState);
  const actions = useMemo(() => makeActions(store.update), [store]);
  const value = useMemo(() => ({ data, loaded, actions }), [data, loaded, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
