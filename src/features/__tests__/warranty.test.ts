import {
  byExpiration,
  coverageUsed,
  describeDuration,
  expirationFromMonths,
  extensionOf,
  fileKind,
  filterProducts,
  reminderDays,
  warrantyStatus,
} from '../warranty';

describe('expiration', () => {
  it('adds months with end-of-month clamping', () => {
    expect(expirationFromMonths('2024-01-15', 12)).toBe('2025-01-15');
    expect(expirationFromMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(expirationFromMonths('2024-02-29', 24)).toBe('2026-02-28');
    expect(expirationFromMonths('2024-01-15', 0)).toBeNull();
  });
  it('describes durations', () => {
    expect(describeDuration(24)).toBe('2 years');
    expect(describeDuration(12)).toBe('1 year');
    expect(describeDuration(6)).toBe('6 months');
    expect(describeDuration(0)).toBe('No warranty');
  });
});

describe('status', () => {
  it('is valid through the expiration day', () => {
    expect(warrantyStatus('2025-06-30', '2025-06-30')).toBe('expiring');
    expect(warrantyStatus('2025-06-30', '2025-07-01')).toBe('expired');
    expect(warrantyStatus('2025-12-31', '2025-06-01')).toBe('active');
    expect(warrantyStatus('2025-06-20', '2025-06-01', 30)).toBe('expiring');
    expect(warrantyStatus('2025-06-20', '2025-06-01', 7)).toBe('active');
    expect(warrantyStatus(null, '2025-06-01')).toBe('none');
  });
  it('computes coverage used', () => {
    expect(coverageUsed('2025-01-01', '2025-01-11', '2025-01-06')).toBe(0.5);
    expect(coverageUsed('2025-01-01', '2025-01-11', '2026-01-01')).toBe(1);
    expect(coverageUsed('2025-01-01', null, '2025-01-06')).toBe(1);
  });
  it('schedules reminders only in the future', () => {
    expect(reminderDays('2025-06-30', 30, '2025-05-01')).toEqual(['2025-05-31', '2025-06-30']);
    expect(reminderDays('2025-06-30', 30, '2025-06-10')).toEqual(['2025-06-30']);
    expect(reminderDays('2025-06-30', 30, '2025-07-01')).toEqual([]);
    expect(reminderDays(null, 30, '2025-07-01')).toEqual([]);
  });
});

describe('filtering', () => {
  const items = [
    { name: 'Laptop', brand: 'Lenovo', category: 'electronics', serialNumber: 'PF-123', storeName: 'TechHub', warrantyExpirationDate: '2026-01-01' },
    { name: 'Fridge', brand: 'Samsung', category: 'appliances', serialNumber: 'RF-9', storeName: 'HomeMart', warrantyExpirationDate: '2025-01-01' },
    { name: 'Chair', brand: 'Ikea', category: 'furniture', serialNumber: '', storeName: 'Ikea', warrantyExpirationDate: null },
  ];
  it('searches name, brand, serial and store', () => {
    expect(filterProducts(items, { query: 'pf-1', today: '2025-06-01' }).map((p) => p.name)).toEqual(['Laptop']);
    expect(filterProducts(items, { query: 'samsung', today: '2025-06-01' }).map((p) => p.name)).toEqual(['Fridge']);
  });
  it('filters by category and status', () => {
    expect(filterProducts(items, { category: 'furniture', today: '2025-06-01' }).map((p) => p.name)).toEqual(['Chair']);
    expect(filterProducts(items, { status: 'expired', today: '2025-06-01' }).map((p) => p.name)).toEqual(['Fridge']);
    expect(filterProducts(items, { status: 'none', today: '2025-06-01' }).map((p) => p.name)).toEqual(['Chair']);
  });
  it('sorts soonest expiration first', () => {
    expect([...items].sort(byExpiration).map((p) => p.name)).toEqual(['Fridge', 'Laptop', 'Chair']);
  });
});

describe('files', () => {
  it('extracts extensions and kinds', () => {
    expect(extensionOf('file:///tmp/IMG_0001.JPG?x=1')).toBe('jpg');
    expect(extensionOf('receipt')).toBe('bin');
    expect(fileKind('image/png')).toBe('image');
    expect(fileKind('pdf')).toBe('pdf');
    expect(fileKind('text/plain')).toBe('other');
  });
});
