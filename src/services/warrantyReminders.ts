import type { SQLiteDatabase } from 'expo-sqlite';

import { getProduct, listProducts, setNotificationIds } from '@/db/repositories';
import { reminderDays } from '@/features/warranty';
import { atTime, formatDate, todayKey } from '@/lib/date';
import { cancelNotification, ensureNotificationPermission, scheduleAt } from '@/services/notifications';

/** Schedules local notifications N days before expiry and on the expiry day (09:00). */
export async function syncProductReminder(db: SQLiteDatabase, productId: string, askPermission = false): Promise<'scheduled' | 'none' | 'denied'> {
  const p = await getProduct(db, productId);
  if (!p) return 'none';
  for (const id of p.notificationIds) await cancelNotification(id);
  const days = p.reminderDaysBefore >= 0 ? reminderDays(p.warrantyExpirationDate, p.reminderDaysBefore, todayKey()) : [];
  if (!days.length || p.reminderDaysBefore < 0) {
    await setNotificationIds(db, p.id, []);
    return 'none';
  }
  if (askPermission && (await ensureNotificationPermission()) !== 'granted') {
    await setNotificationIds(db, p.id, []);
    return 'denied';
  }
  const ids: string[] = [];
  for (const d of days) {
    const isLast = d === p.warrantyExpirationDate;
    const id = await scheduleAt(
      atTime(d, 9, 0),
      isLast ? `${p.name}: warranty ends today` : `${p.name}: warranty ends soon`,
      isLast ? 'Last day to make a warranty claim.' : `Coverage ends ${formatDate(p.warrantyExpirationDate!, 'long')}.`,
      { productId: p.id },
    );
    if (id) ids.push(id);
  }
  await setNotificationIds(db, p.id, ids);
  return ids.length ? 'scheduled' : 'none';
}

export async function resyncAll(db: SQLiteDatabase): Promise<void> {
  for (const p of await listProducts(db)) await syncProductReminder(db, p.id);
}
