import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { EmptyNote, ProductRow } from '@/components/ProductRow';
import { Button, Card, Divider, EmptyState, Fab, LoadingView, Row, Screen, SectionHeader, StatCard } from '@/components/ui';
import { listProducts } from '@/db/repositories';
import { byExpiration, warrantyStatus } from '@/features/warranty';
import { useFocusData } from '@/hooks/useAsync';
import { useCurrency, useSoonDays } from '@/hooks/useSettings';
import { todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { loadSampleProducts } from '@/services/sampleData';

export default function Dashboard() {
  const db = useSQLiteContext();
  const { code } = useCurrency();
  const [soon] = useSoonDays();
  const { data, loading, reload } = useFocusData(() => listProducts(db), [db]);
  if (loading || !data) return <LoadingView />;

  const today = todayKey();
  const status = (p: (typeof data)[number]) => warrantyStatus(p.warrantyExpirationDate, today, soon);
  const active = data.filter((p) => status(p) === 'active');
  const expiring = data.filter((p) => status(p) === 'expiring').sort(byExpiration);
  const expired = data.filter((p) => status(p) === 'expired');
  const value = data.reduce((a, p) => a + p.purchasePrice, 0);
  const coveredValue = [...active, ...expiring].reduce((a, p) => a + p.purchasePrice, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        {data.length === 0 ? (
          <>
            <EmptyState icon="shield-checkmark-outline" title="No products yet" message="Add the things you buy with a warranty: laptops, phones, appliances, furniture. Attach the receipt so it’s always at hand." actionLabel="Add product" onAction={() => router.push('/product/edit')} />
            <Button title="Add example products" variant="ghost" icon="sparkles-outline" onPress={async () => { await loadSampleProducts(db, code); await reload(); }} />
          </>
        ) : (
          <>
            <Row>
              <StatCard label="Active" value={String(active.length)} icon="shield-checkmark-outline" tone="success" />
              <StatCard label="Expiring soon" value={String(expiring.length)} icon="alarm-outline" tone={expiring.length ? 'warning' : 'default'} hint={`within ${soon} days`} />
            </Row>
            <Row>
              <StatCard label="Expired" value={String(expired.length)} icon="close-circle-outline" tone={expired.length ? 'danger' : 'default'} />
              <StatCard label="Total purchase value" value={formatMoney(value, code, { compact: true })} icon="cash-outline" hint={`${formatMoney(coveredValue, code, { compact: true })} still covered`} />
            </Row>
            <SectionHeader title="Expiring soon" actionLabel="Calendar" onAction={() => router.push('/(tabs)/calendar')} />
            <Card>
              {expiring.length === 0 ? (
                <EmptyNote text={`Nothing expires in the next ${soon} days.`} />
              ) : (
                expiring.map((p, i) => (
                  <View key={p.id}>
                    {i ? <Divider /> : null}
                    <ProductRow product={p} />
                  </View>
                ))
              )}
            </Card>
            <SectionHeader title="Recently added" actionLabel="All products" onAction={() => router.push('/(tabs)/products')} />
            <Card>
              {data.slice(0, 4).map((p, i) => (
                <View key={p.id}>
                  {i ? <Divider /> : null}
                  <ProductRow product={p} />
                </View>
              ))}
            </Card>
            {expired.length ? <Button title={`View ${expired.length} expired warrant${expired.length === 1 ? 'y' : 'ies'}`} variant="ghost" icon="archive-outline" onPress={() => router.push('/expired')} /> : null}
          </>
        )}
      </Screen>
      <Fab accessibilityLabel="Add product" onPress={() => router.push('/product/edit')} />
    </View>
  );
}
