import { addDays, addMonths, diffDays, type DateKey } from '@/lib/date';

export type WarrantyStatus = 'active' | 'expiring' | 'expired' | 'none';

/** Warranty end date: purchase date + N months (same day of month, clamped). 0 months means no warranty. */
export function expirationFromMonths(purchaseDate: DateKey, months: number): DateKey | null {
  if (!Number.isInteger(months) || months <= 0) return null;
  return addMonths(purchaseDate, months);
}

export function daysLeft(expiration: DateKey | null, today: DateKey): number | null {
  return expiration ? diffDays(today, expiration) : null;
}

/**
 * Status relative to today. A warranty is valid through its expiration date
 * (inclusive). "Expiring" means within `soonDays` days.
 */
export function warrantyStatus(expiration: DateKey | null, today: DateKey, soonDays = 30): WarrantyStatus {
  const d = daysLeft(expiration, today);
  if (d === null) return 'none';
  if (d < 0) return 'expired';
  if (d <= soonDays) return 'expiring';
  return 'active';
}

/** Fraction of the warranty period used (0..1). */
export function coverageUsed(purchaseDate: DateKey, expiration: DateKey | null, today: DateKey): number {
  if (!expiration) return 1;
  const total = Math.max(1, diffDays(purchaseDate, expiration));
  return Math.max(0, Math.min(1, diffDays(purchaseDate, today) / total));
}

/** Days on which reminders should fire (only future ones). */
export function reminderDays(expiration: DateKey | null, daysBefore: number, today: DateKey): DateKey[] {
  if (!expiration) return [];
  const out: DateKey[] = [];
  const before = addDays(expiration, -Math.max(0, daysBefore));
  if (daysBefore > 0 && before > today) out.push(before);
  if (expiration >= today) out.push(expiration);
  return out;
}

export function describeDuration(months: number): string {
  if (months <= 0) return 'No warranty';
  if (months % 12 === 0) return `${months / 12} year${months === 12 ? '' : 's'}`;
  return `${months} month${months === 1 ? '' : 's'}`;
}

export interface ProductLike {
  name: string;
  brand: string;
  category: string;
  serialNumber: string;
  storeName: string;
  warrantyExpirationDate: DateKey | null;
}

/** Text search across name, brand, serial and store, plus category and status filters. */
export function filterProducts<T extends ProductLike>(
  items: readonly T[],
  opts: { query?: string; category?: string | null; status?: WarrantyStatus | 'all'; today: DateKey; soonDays?: number },
): T[] {
  const q = opts.query?.trim().toLowerCase() ?? '';
  return items.filter((p) => {
    if (opts.category && p.category !== opts.category) return false;
    if (opts.status && opts.status !== 'all' && warrantyStatus(p.warrantyExpirationDate, opts.today, opts.soonDays) !== opts.status) return false;
    if (!q) return true;
    return [p.name, p.brand, p.serialNumber, p.storeName].some((f) => f.toLowerCase().includes(q));
  });
}

/** Sorts by expiration: soonest first, products without warranty last. */
export function byExpiration<T extends { warrantyExpirationDate: DateKey | null }>(a: T, b: T): number {
  if (!a.warrantyExpirationDate) return b.warrantyExpirationDate ? 1 : 0;
  if (!b.warrantyExpirationDate) return -1;
  return a.warrantyExpirationDate.localeCompare(b.warrantyExpirationDate);
}

/** Extracts a safe file extension from a name or URI. */
export function extensionOf(nameOrUri: string, fallback = 'bin'): string {
  const clean = nameOrUri.split(/[?#]/)[0] ?? '';
  const m = /\.([a-z0-9]{1,5})$/i.exec(clean);
  return m ? m[1]!.toLowerCase() : fallback;
}

export function fileKind(mimeOrExt: string): 'image' | 'pdf' | 'other' {
  const s = mimeOrExt.toLowerCase();
  if (s.startsWith('image/') || ['jpg', 'jpeg', 'png', 'heic', 'webp', 'gif'].includes(s)) return 'image';
  if (s === 'application/pdf' || s === 'pdf') return 'pdf';
  return 'other';
}
