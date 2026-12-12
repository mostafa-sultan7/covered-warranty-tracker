import type { IconName } from '@/components/ui';
import catalog from '@/data/catalog.json';

export const CATEGORIES = catalog.categories as { id: string; name: string; icon: IconName; color: string }[];

export function category(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1]!;
}
