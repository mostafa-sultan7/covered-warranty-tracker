import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { EmptyNote, ProductRow } from '@/components/ProductRow';
import { AppText, Card, Divider, LoadingView, MonthGrid, MonthNavigator, Screen, SectionHeader } from '@/components/ui';
import { listProducts } from '@/db/repositories';
import { byExpiration } from '@/features/warranty';
import { useFocusData } from '@/hooks/useAsync';
import { endOfMonth, formatDate, formatMonth, parts, todayKey, type DateKey } from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';

export default function WarrantyCalendar() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const t = parts(todayKey());
  const [ym, setYm] = useState({ year: t.year, month: t.month });
  const [selected, setSelected] = useState<DateKey | null>(null);
  const { data, loading } = useFocusData(() => listProducts(db), [db]);
  if (loading || !data) return <LoadingView />;

  const from = `${ym.year}-${String(ym.month).padStart(2, '0')}-01`;
  const to = endOfMonth(from);
  const today = todayKey();
  const inMonth = data.filter((p) => p.warrantyExpirationDate && p.warrantyExpirationDate >= from && p.warrantyExpirationDate <= to).sort(byExpiration);
  const markers: Record<DateKey, string> = {};
  const heat: Record<DateKey, number> = {};
  for (const p of inMonth) {
    markers[p.warrantyExpirationDate!] = p.warrantyExpirationDate! < today ? colors.danger : colors.warning;
    heat[p.warrantyExpirationDate!] = 0.2;
  }
  const shown = selected ? inMonth.filter((p) => p.warrantyExpirationDate === selected) : inMonth;
  const upcoming = data.filter((p) => p.warrantyExpirationDate && p.warrantyExpirationDate >= today).sort(byExpiration).slice(0, 5);

  return (
    <Screen>
      <Card>
        <MonthNavigator year={ym.year} month={ym.month} onChange={(year, month) => { setYm({ year, month }); setSelected(null); }} />
        <MonthGrid year={ym.year} month={ym.month} markers={markers} heat={heat} selected={selected} onSelect={(d) => setSelected(selected === d ? null : d)} weekStartsOn={1} />
      </Card>
      <SectionHeader title={selected ? `Expiring ${formatDate(selected)}` : `Expiring in ${formatMonth(ym.year, ym.month)}`} />
      <Card>
        {shown.length === 0 ? (
          <EmptyNote text={selected ? 'Nothing expires on this day.' : 'No warranties end this month.'} />
        ) : (
          shown.map((p, i) => (
            <View key={p.id}>
              {i ? <Divider /> : null}
              <ProductRow product={p} />
            </View>
          ))
        )}
      </Card>
      <SectionHeader title="Next to expire" />
      <Card>
        {upcoming.length === 0 ? (
          <EmptyNote text="No upcoming expirations." />
        ) : (
          upcoming.map((p, i) => (
            <View key={p.id}>
              {i ? <Divider /> : null}
              <ProductRow product={p} />
            </View>
          ))
        )}
      </Card>
      <AppText variant="caption" tone="muted">
        Dots mark the last day of coverage. Orange is upcoming, red is already expired.
      </AppText>
    </Screen>
  );
}
