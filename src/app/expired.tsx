import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { ProductRow } from '@/components/ProductRow';
import { AppText, Card, Divider, EmptyState, LoadingView, Screen } from '@/components/ui';
import { listProducts } from '@/db/repositories';
import { warrantyStatus } from '@/features/warranty';
import { useFocusData } from '@/hooks/useAsync';
import { todayKey } from '@/lib/date';

export default function Expired() {
  const db = useSQLiteContext();
  const { data, loading } = useFocusData(() => listProducts(db), [db]);
  if (loading || !data) return <LoadingView />;
  const today = todayKey();
  const expired = data.filter((p) => warrantyStatus(p.warrantyExpirationDate, today) === 'expired').sort((a, b) => (b.warrantyExpirationDate ?? '').localeCompare(a.warrantyExpirationDate ?? ''));
  return (
    <Screen>
      {expired.length === 0 ? (
        <EmptyState icon="happy-outline" title="Nothing has expired" message="Products whose warranty has ended will appear here, most recent first." />
      ) : (
        <>
          <AppText variant="caption" tone="muted">
            Keep these records for resale, insurance claims or extended-warranty offers. Delete them from the product page when you no longer need them.
          </AppText>
          <Card>
            {expired.map((p, i) => (
              <View key={p.id}>
                {i ? <Divider /> : null}
                <ProductRow product={p} />
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
