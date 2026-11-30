export type TxType = 'income' | 'expense';

/** A recorded (actual) daily income or outcome. Dates are local `YYYY-MM-DD`. */
export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string;
  date: string;
}

/** A frequent monthly outcome (bill), e.g. rent, internet, phone. */
export interface Recurring {
  id: string;
  name: string;
  amount: number;
  category: string;
  /** Day of month the bill is due (1-31, clamped to the month's length). */
  dayOfMonth: number;
  active: boolean;
  /** monthKey (`YYYY-MM`) -> id of the transaction recorded when paid. */
  paid: Record<string, string>;
}

/** An estimated future income or outcome on a given date. */
export interface Planned {
  id: string;
  type: TxType;
  name: string;
  amount: number;
  category: string;
  date: string;
  /** Set once it has been received/paid and turned into a transaction. */
  txId?: string;
}

/** Positive = deposit into the goal, negative = withdrawal. */
export interface Contribution {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  targetDate: string;
  color: string;
  createdAt: string;
  contributions: Contribution[];
}

export interface Settings {
  openingBalance: number;
}

export interface AppData {
  version: 1;
  transactions: Transaction[];
  recurring: Recurring[];
  planned: Planned[];
  goals: Goal[];
  /** expense category id -> monthly limit */
  budgets: Record<string, number>;
  settings: Settings;
}
