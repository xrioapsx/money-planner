import { addMonths, currentMonthKey, monthKey, monthsUntil, todayISO } from './format';
import type { AppData, Goal } from './types';

export const goalSaved = (g: Goal) => g.contributions.reduce((s, c) => s + c.amount, 0);

export const savingsTotal = (d: AppData) => d.goals.reduce((s, g) => s + goalSaved(g), 0);

/** Spendable money: opening balance + all income − all outcome − money moved into savings goals. */
export function availableBalance(d: AppData): number {
  const net = d.transactions.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
  return d.settings.openingBalance + net - savingsTotal(d);
}

export interface MonthTotals {
  income: number;
  expense: number;
  net: number;
  expenseByCat: Record<string, number>;
  incomeByCat: Record<string, number>;
  count: number;
}

export function monthTotals(d: AppData, key: string): MonthTotals {
  const res: MonthTotals = { income: 0, expense: 0, net: 0, expenseByCat: {}, incomeByCat: {}, count: 0 };
  for (const t of d.transactions) {
    if (monthKey(t.date) !== key) continue;
    res.count++;
    const bucket = t.type === 'income' ? res.incomeByCat : res.expenseByCat;
    bucket[t.category] = (bucket[t.category] ?? 0) + t.amount;
    if (t.type === 'income') res.income += t.amount;
    else res.expense += t.amount;
  }
  res.net = res.income - res.expense;
  return res;
}

/** Average monthly (income − outcome) over the last `n` complete months that have data. */
export function averageMonthlySurplus(d: AppData, n = 3): number | null {
  const nets: number[] = [];
  for (let i = 1; i <= n; i++) {
    const t = monthTotals(d, addMonths(currentMonthKey(), -i));
    if (t.count > 0) nets.push(t.net);
  }
  if (nets.length === 0) return null;
  return nets.reduce((a, b) => a + b, 0) / nets.length;
}

export interface GoalPlan {
  saved: number;
  remaining: number;
  progress: number;
  monthsLeft: number;
  perMonth: number;
  status: 'done' | 'overdue' | 'active';
}

export function goalPlan(g: Goal, today = todayISO()): GoalPlan {
  const saved = goalSaved(g);
  const remaining = Math.max(0, g.target - saved);
  const progress = g.target > 0 ? Math.min(1, saved / g.target) : 0;
  if (remaining === 0) return { saved, remaining, progress, monthsLeft: 0, perMonth: 0, status: 'done' };
  if (g.targetDate < today) return { saved, remaining, progress, monthsLeft: 0, perMonth: remaining, status: 'overdue' };
  // Count the current month as a saving month too.
  const monthsLeft = Math.max(1, monthsUntil(today, g.targetDate) + 1);
  return { saved, remaining, progress, monthsLeft, perMonth: Math.ceil(remaining / monthsLeft), status: 'active' };
}
