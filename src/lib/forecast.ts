import { addDays, addMonths, dayInMonth, daysBetween, monthKey, todayISO } from './format';
import { availableBalance } from './selectors';
import type { AppData, TxType } from './types';

export interface UpcomingEvent {
  key: string;
  kind: 'planned' | 'recurring';
  refId: string;
  type: TxType;
  name: string;
  category: string;
  amount: number;
  date: string;
  /** For recurring bills: which month this occurrence belongs to. */
  month?: string;
  overdue: boolean;
}

/**
 * Unsettled estimates and bills due between today and today+days.
 * Overdue items (date before today, still not settled) are included and flagged.
 * Overdue bills are only looked up for the current month, so old months don't pile up forever.
 */
export function upcomingEvents(d: AppData, days: number, today = todayISO()): UpcomingEvent[] {
  const end = addDays(today, days);
  const events: UpcomingEvent[] = [];

  for (const p of d.planned) {
    if (p.txId || p.date > end) continue;
    events.push({
      key: `p-${p.id}`,
      kind: 'planned',
      refId: p.id,
      type: p.type,
      name: p.name,
      category: p.category,
      amount: p.amount,
      date: p.date,
      overdue: p.date < today,
    });
  }

  for (const r of d.recurring) {
    if (!r.active) continue;
    for (let m = monthKey(today); m <= monthKey(end); m = addMonths(m, 1)) {
      const date = dayInMonth(m, r.dayOfMonth);
      if (r.paid[m] || date > end) continue;
      events.push({
        key: `r-${r.id}-${m}`,
        kind: 'recurring',
        refId: r.id,
        type: 'expense',
        name: r.name,
        category: r.category,
        amount: r.amount,
        date,
        month: m,
        overdue: date < today,
      });
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || (a.type === 'income' ? -1 : 1));
}

export interface Forecast {
  start: number;
  points: { date: string; balance: number }[];
  events: (UpcomingEvent & { balanceAfter: number })[];
  lowest: { date: string; balance: number };
  end: number;
  totalIn: number;
  totalOut: number;
}

/** Day-by-day projected balance: today's available balance + estimates + unpaid bills. */
export function buildForecast(d: AppData, days: number, today = todayISO()): Forecast {
  const start = availableBalance(d);
  const events = upcomingEvents(d, days, today);
  const byDay = new Map<number, number>();
  let totalIn = 0;
  let totalOut = 0;
  let running = start;
  const withBalance = events.map((e) => {
    const delta = e.type === 'income' ? e.amount : -e.amount;
    if (delta > 0) totalIn += delta;
    else totalOut -= delta;
    const idx = Math.max(0, daysBetween(today, e.date));
    byDay.set(idx, (byDay.get(idx) ?? 0) + delta);
    running += delta;
    return { ...e, balanceAfter: running };
  });

  const points: Forecast['points'] = [];
  let bal = start;
  let lowest = { date: today, balance: start };
  for (let i = 0; i <= days; i++) {
    bal += byDay.get(i) ?? 0;
    const date = addDays(today, i);
    points.push({ date, balance: bal });
    if (bal < lowest.balance) lowest = { date, balance: bal };
  }
  return { start, points, events: withBalance, lowest, end: bal, totalIn, totalOut };
}
