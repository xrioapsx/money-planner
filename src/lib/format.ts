const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');

export function groupThousands(n: number): string {
  return Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Rp 1.500.000 — IDR has no decimals. */
export function formatIDR(n: number, opts: { sign?: boolean } = {}): string {
  const sign = n < 0 ? '-' : opts.sign && n > 0 ? '+' : '';
  return `${sign}Rp ${groupThousands(n)}`;
}

/** Compact form for chart labels: 1,5jt / 250rb / 2M. */
export function formatShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const fmt = (v: number) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  if (a >= 1e9) return `${sign}${fmt(a / 1e9)}M`;
  if (a >= 1e6) return `${sign}${fmt(a / 1e6)}jt`;
  if (a >= 1e3) return `${sign}${fmt(a / 1e3)}rb`;
  return `${sign}${Math.round(a)}`;
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayISO = () => toISO(new Date());

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

export const monthKey = (iso: string) => iso.slice(0, 7);
export const currentMonthKey = () => monthKey(todayISO());

export function addMonths(key: string, n: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** The date in month `key` for a given day, clamped (31 -> 30/28 etc). */
export function dayInMonth(key: string, day: number): string {
  return `${key}-${pad(Math.min(day, daysInMonth(key)))}`;
}

export function monthLabel(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  return short ? `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}` : `${MONTHS[m - 1]} ${y}`;
}

export function monthsUntil(fromISO: string, toISOStr: string): number {
  const a = parseISO(fromISO);
  const b = parseISO(toISOStr);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 0 : -1);
}

export function dateLabel(iso: string, opts: { relative?: boolean; weekday?: boolean } = { relative: true, weekday: true }): string {
  if (opts.relative) {
    const diff = daysBetween(todayISO(), iso);
    if (diff === 0) return 'Today';
    if (diff === -1) return 'Yesterday';
    if (diff === 1) return 'Tomorrow';
  }
  const d = parseISO(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  const base = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${sameYear && opts.relative ? '' : ` ${d.getFullYear()}`}`;
  return opts.weekday ? `${DAYS_SHORT[d.getDay()]}, ${base}` : base;
}

export function shortDate(iso: string): string {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
