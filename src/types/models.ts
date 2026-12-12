export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  purchaseDate: string;
  /** Minor units of the app currency. */
  purchasePrice: number;
  warrantyMonths: number;
  /** Null when the product has no warranty. */
  warrantyExpirationDate: string | null;
  serialNumber: string;
  storeName: string;
  notes: string;
  reminderDaysBefore: number;
  notificationIds: string[];
  createdAt: string;
}

export interface ProductWithCount extends Product {
  attachmentCount: number;
}

export interface Attachment {
  id: string;
  productId: string;
  /** Path relative to the app's document directory. */
  localFileUri: string;
  fileName: string;
  fileType: string;
  createdAt: string;
}
