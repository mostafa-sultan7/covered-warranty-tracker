import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import { ProductRow } from '@/components/ProductRow';
import { AppText, Card, Chip, ChipRow, Divider, EmptyState, Fab, LoadingView, Screen, SegmentedControl, TextField } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import { listProducts } from '@/db/repositories';
import { byExpiration, filterProducts, type WarrantyStatus } from '@/features/warranty';
import { useFocusData } from '@/hooks/useAsync';
import { useSoonDays } from '@/hooks/useSettings';
import { todayKey } from '@/lib/date';

export default function Products() {
  const db = useSQLiteContext();
  const [soon] = useSoonDays();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [status, setStatus] = useState<WarrantyStatus | 'all'>('all');
  const { data, loading } = useFocusData(() => listProducts(db), [db]);
  const list = useMemo(() => filterProducts(data ?? [], { query, category: cat, status, today: todayKey(), soonDays: soon }).sort(byExpiration), [data, query, cat, status, soon]);
  if (loading || !data) return <LoadingView />;

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <TextField placeholder="Search name, brand, serial or store" value={query} onChangeText={setQuery} accessibilityLabel="Search products" autoCorrect={false} />
        <SegmentedControl
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All' },
            { value: 'active', label: 'Active' },
            { value: 'expiring', label: 'Soon' },
            { value: 'expired', label: 'Expired' },
          ]}
        />
        <ChipRow>
          <Chip label="All categories" selected={!cat} onPress={() => setCat(null)} />
          {CATEGORIES.filter((c) => data.some((p) => p.category === c.id)).map((c) => (
            <Chip key={c.id} label={c.name} icon={c.icon} color={c.color} selected={cat === c.id} onPress={() => setCat(cat === c.id ? null : c.id)} />
          ))}
        </ChipRow>
        <AppText variant="caption" tone="muted">
          {list.length} of {data.length} product{data.length === 1 ? '' : 's'} · sorted by expiration
        </AppText>
        {list.length === 0 ? (
          <EmptyState icon="search" title={data.length ? 'No matches' : 'No products yet'} message={data.length ? 'Try a different search or filter.' : undefined} actionLabel={data.length ? undefined : 'Add product'} onAction={data.length ? undefined : () => router.push('/product/edit')} />
        ) : (
          <Card>
            {list.map((p, i) => (
              <View key={p.id}>
                {i ? <Divider /> : null}
                <ProductRow product={p} />
              </View>
            ))}
          </Card>
        )}
      </Screen>
      <Fab accessibilityLabel="Add product" onPress={() => router.push('/product/edit')} />
    </View>
  );
}
