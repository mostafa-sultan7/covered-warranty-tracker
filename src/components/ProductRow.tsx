import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText, Badge, IconCircle, ListRow } from '@/components/ui';
import { category } from '@/constants/categories';
import { daysLeft, warrantyStatus } from '@/features/warranty';
import { useSoonDays } from '@/hooks/useSettings';
import { formatDate, todayKey } from '@/lib/date';
import type { Product } from '@/types/models';

export function StatusBadge({ expiration }: { expiration: string | null }) {
  const [soon] = useSoonDays();
  const today = todayKey();
  const s = warrantyStatus(expiration, today, soon);
  const d = daysLeft(expiration, today);
  if (s === 'none') return <Badge label="No warranty" tone="muted" />;
  if (s === 'expired') return <Badge label="Expired" tone="danger" />;
  if (s === 'expiring') return <Badge label={d === 0 ? 'Ends today' : `${d} day${d === 1 ? '' : 's'} left`} tone="warning" />;
  return <Badge label="Active" tone="success" />;
}

export function ProductRow({ product }: { product: Product }) {
  const c = category(product.category);
  return (
    <ListRow
      title={product.name}
      subtitle={[product.brand, product.warrantyExpirationDate ? `until ${formatDate(product.warrantyExpirationDate)}` : null].filter(Boolean).join(' · ')}
      leading={<IconCircle icon={c.icon} color={c.color} />}
      right={
        <View style={{ alignItems: 'flex-end' }}>
          <StatusBadge expiration={product.warrantyExpirationDate} />
        </View>
      }
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
    />
  );
}

export function EmptyNote({ text }: { text: string }) {
  return <AppText tone="muted">{text}</AppText>;
}
