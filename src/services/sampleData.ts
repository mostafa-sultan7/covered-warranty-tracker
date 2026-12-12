import type { SQLiteDatabase } from 'expo-sqlite';

import { saveProduct } from '@/db/repositories';
import { expirationFromMonths } from '@/features/warranty';
import { addDays, addMonths, todayKey } from '@/lib/date';
import { getCurrency } from '@/lib/money';

import { syncProductReminder } from './warrantyReminders';

export async function loadSampleProducts(db: SQLiteDatabase, currency: string): Promise<void> {
  const s = 10 ** getCurrency(currency).decimals;
  const t = todayKey();
  const items: [string, string, string, string, number, number, string, string][] = [
    ['ThinkPad X1 Carbon', 'Lenovo', 'electronics', addMonths(t, -10), 1649, 36, 'TechHub', 'PF-4XK29Q'],
    ['Galaxy S24', 'Samsung', 'phones', addDays(addMonths(t, -24), 18), 899, 24, 'MobileWorld', 'R5CX10ABCD'],
    ['Refrigerator RF28', 'Samsung', 'appliances', addMonths(t, -14), 1299, 24, 'HomeMart', 'RF28T5001SR'],
    ['Espresso machine', 'Breville', 'kitchen', addMonths(t, -26), 549, 24, 'KitchenPro', 'BES870XL-221'],
    ['Office chair', 'Herman Miller', 'furniture', addMonths(t, -5), 1195, 144, 'DesignStore', ''],
  ];
  for (const [name, brand, category, date, price, months, store, serial] of items) {
    const id = await saveProduct(db, {
      name, brand, category, purchaseDate: date, purchasePrice: Math.round(price * s), warrantyMonths: months,
      warrantyExpirationDate: expirationFromMonths(date, months), serialNumber: serial, storeName: store, notes: '', reminderDaysBefore: 30,
    });
    await syncProductReminder(db, id);
  }
}
