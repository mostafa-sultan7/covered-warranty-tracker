import type { SQLiteDatabase } from 'expo-sqlite';

import { createId, nowISO } from '@/lib/id';
import type { Attachment, Product, ProductWithCount } from '@/types/models';

interface ProductRow {
  id: string;
  name: string;
  brand: string;
  category: string;
  purchase_date: string;
  purchase_price: number;
  warranty_months: number;
  warranty_expiration_date: string | null;
  serial_number: string;
  store_name: string;
  notes: string;
  reminder_days_before: number;
  notification_ids: string;
  created_at: string;
  attachment_count?: number;
}

interface AttachmentRow {
  id: string;
  product_id: string;
  local_file_uri: string;
  file_name: string;
  file_type: string;
  created_at: string;
}

const parseIds = (s: string): string[] => {
  try {
    return JSON.parse(s) as string[];
  } catch {
    return [];
  }
};

const toProduct = (r: ProductRow): ProductWithCount => ({
  id: r.id,
  name: r.name,
  brand: r.brand,
  category: r.category,
  purchaseDate: r.purchase_date,
  purchasePrice: r.purchase_price,
  warrantyMonths: r.warranty_months,
  warrantyExpirationDate: r.warranty_expiration_date,
  serialNumber: r.serial_number,
  storeName: r.store_name,
  notes: r.notes,
  reminderDaysBefore: r.reminder_days_before,
  notificationIds: parseIds(r.notification_ids),
  createdAt: r.created_at,
  attachmentCount: r.attachment_count ?? 0,
});

const toAttachment = (r: AttachmentRow): Attachment => ({ id: r.id, productId: r.product_id, localFileUri: r.local_file_uri, fileName: r.file_name, fileType: r.file_type, createdAt: r.created_at });

const SELECT = 'SELECT p.*, (SELECT COUNT(*) FROM attachments WHERE product_id = p.id) AS attachment_count FROM products p';

export async function listProducts(db: SQLiteDatabase): Promise<ProductWithCount[]> {
  return (await db.getAllAsync<ProductRow>(`${SELECT} ORDER BY p.created_at DESC`)).map(toProduct);
}

export async function getProduct(db: SQLiteDatabase, id: string): Promise<ProductWithCount | null> {
  const r = await db.getFirstAsync<ProductRow>(`${SELECT} WHERE p.id = ?`, id);
  return r ? toProduct(r) : null;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'notificationIds'> & { id?: string };

export async function saveProduct(db: SQLiteDatabase, p: ProductInput): Promise<string> {
  const vals = [p.name.trim(), p.brand.trim(), p.category, p.purchaseDate, p.purchasePrice, p.warrantyMonths, p.warrantyExpirationDate, p.serialNumber.trim(), p.storeName.trim(), p.notes.trim(), p.reminderDaysBefore] as const;
  if (p.id) {
    await db.runAsync(
      `UPDATE products SET name = ?, brand = ?, category = ?, purchase_date = ?, purchase_price = ?, warranty_months = ?, warranty_expiration_date = ?,
       serial_number = ?, store_name = ?, notes = ?, reminder_days_before = ? WHERE id = ?`,
      ...vals, p.id,
    );
    return p.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO products (name, brand, category, purchase_date, purchase_price, warranty_months, warranty_expiration_date, serial_number, store_name, notes,
     reminder_days_before, id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...vals, id, nowISO(),
  );
  return id;
}

export async function setNotificationIds(db: SQLiteDatabase, id: string, ids: string[]): Promise<void> {
  await db.runAsync('UPDATE products SET notification_ids = ? WHERE id = ?', JSON.stringify(ids), id);
}

export async function deleteProduct(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM attachments WHERE product_id = ?', id);
    await db.runAsync('DELETE FROM products WHERE id = ?', id);
  });
}

export async function listAttachments(db: SQLiteDatabase, productId: string): Promise<Attachment[]> {
  return (await db.getAllAsync<AttachmentRow>('SELECT * FROM attachments WHERE product_id = ? ORDER BY created_at', productId)).map(toAttachment);
}

export async function addAttachment(db: SQLiteDatabase, a: Omit<Attachment, 'id' | 'createdAt'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO attachments (id, product_id, local_file_uri, file_name, file_type, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    createId(), a.productId, a.localFileUri, a.fileName, a.fileType, nowISO(),
  );
}

export async function deleteAttachmentRow(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM attachments WHERE id = ?', id);
}
