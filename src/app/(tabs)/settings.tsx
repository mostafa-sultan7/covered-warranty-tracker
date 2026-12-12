import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SegmentedControl, SelectField, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useCurrency, useSoonDays } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { CURRENCIES } from '@/lib/money';
import { deleteAllFiles } from '@/services/attachments';
import { cancelAllNotifications } from '@/services/notifications';
import { loadSampleProducts } from '@/services/sampleData';

export default function Settings() {
  const db = useSQLiteContext();
  const { code, setCode } = useCurrency();
  const [soon, setSoon] = useSoonDays();
  return (
    <Screen>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <SegmentedControl
            label="“Expiring soon” means within"
            value={String(soon)}
            onChange={(v) => setSoon(Number(v))}
            options={[{ value: '14', label: '14 days' }, { value: '30', label: '30 days' }, { value: '60', label: '60 days' }, { value: '90', label: '90 days' }]}
          />
          <AppText variant="caption" tone="muted">
            Also used as the default reminder for new products.
          </AppText>
          <SelectField label="Currency" value={code} searchable onChange={setCode} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />
          <ThemeModePicker />
        </View>
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button title="Add example products" variant="secondary" icon="sparkles-outline" onPress={async () => { await loadSampleProducts(db, code); notify('Example products added'); }} />
          <Button
            title="Delete all data"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (!(await confirmDestructive('Delete everything?', 'All products, attachments and reminders will be removed from this device.', 'Delete everything'))) return;
              await cancelAllNotifications();
              deleteAllFiles();
              await db.execAsync('DELETE FROM attachments; DELETE FROM products;');
              notify('All data deleted');
            }}
          />
        </View>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} never uploads your documents. Receipts and photos are stored privately inside the app.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
