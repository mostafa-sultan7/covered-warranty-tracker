import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';

import { AppText, Button, Chip, ChipRow, DateField, LoadingView, Row, Screen, SectionHeader, SegmentedControl, SelectField, TextField } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import { getProduct, saveProduct } from '@/db/repositories';
import { describeDuration, expirationFromMonths } from '@/features/warranty';
import { useCurrency, useSoonDays } from '@/hooks/useSettings';
import { notify } from '@/lib/confirm';
import { formatDate, todayKey } from '@/lib/date';
import { parseAmount, toInputString } from '@/lib/money';
import { parseInteger } from '@/lib/validation';
import { syncProductReminder } from '@/services/warrantyReminders';

type Mode = 'months' | 'date' | 'none';
const MONTH_CHIPS = [6, 12, 24, 36, 60];
const REMINDER_OPTIONS = [
  { value: '-1', label: 'Off' },
  { value: '7', label: '1 week' },
  { value: '30', label: '30 days' },
  { value: '60', label: '60 days' },
  { value: '90', label: '90 days' },
];

export default function EditProduct() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { currency } = useCurrency();
  const [soon] = useSoonDays();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [purchaseDate, setPurchaseDate] = useState(todayKey());
  const [price, setPrice] = useState('');
  const [mode, setMode] = useState<Mode>('months');
  const [months, setMonths] = useState('12');
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [store, setStore] = useState('');
  const [serial, setSerial] = useState('');
  const [notes, setNotes] = useState('');
  const [reminder, setReminder] = useState(String(soon));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      setReminder(String(soon));
      return;
    }
    getProduct(db, id).then((p) => {
      if (p) {
        setName(p.name);
        setBrand(p.brand);
        setCat(p.category);
        setPurchaseDate(p.purchaseDate);
        setPrice(p.purchasePrice ? toInputString(p.purchasePrice, currency.decimals) : '');
        if (!p.warrantyExpirationDate) setMode('none');
        else if (p.warrantyMonths > 0 && expirationFromMonths(p.purchaseDate, p.warrantyMonths) === p.warrantyExpirationDate) {
          setMode('months');
          setMonths(String(p.warrantyMonths));
        } else {
          setMode('date');
          setCustomDate(p.warrantyExpirationDate);
        }
        setStore(p.storeName);
        setSerial(p.serialNumber);
        setNotes(p.notes);
        setReminder(String(p.reminderDaysBefore));
      }
      setLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, currency.decimals]);

  const m = parseInteger(months);
  const expiration = mode === 'none' ? null : mode === 'months' ? (m !== null ? expirationFromMonths(purchaseDate, m) : null) : customDate;

  const onSave = async () => {
    const e: Record<string, string | undefined> = {};
    if (!name.trim()) e.name = 'Enter the product name.';
    if (!cat) e.cat = 'Choose a category.';
    if (purchaseDate > todayKey()) e.date = 'Purchase date can’t be in the future.';
    const p = price.trim() ? parseAmount(price, currency.decimals) : 0;
    if (p === null) e.price = 'Enter a valid price.';
    if (mode === 'months' && (m === null || m < 1 || m > 600)) e.months = 'Enter 1–600 months.';
    if (mode === 'date' && !customDate) e.custom = 'Pick the date coverage ends.';
    if (mode === 'date' && customDate && customDate < purchaseDate) e.custom = 'Must be after the purchase date.';
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSaving(true);
    try {
      const pid = await saveProduct(db, {
        id,
        name,
        brand,
        category: cat!,
        purchaseDate,
        purchasePrice: p!,
        warrantyMonths: mode === 'months' ? m! : 0,
        warrantyExpirationDate: expiration,
        serialNumber: serial,
        storeName: store,
        notes,
        reminderDaysBefore: Number(reminder),
      });
      const r = await syncProductReminder(db, pid, Number(reminder) >= 0 && !!expiration);
      if (r === 'denied') notify('Reminder not scheduled', 'Notifications are turned off for this app. Expiring items still show on the dashboard.');
      if (id) router.back();
      else router.replace({ pathname: '/product/[id]', params: { id: pid } });
    } catch (err) {
      notify('Could not save', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit product' : 'Add product' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save' : 'Add product'} size="lg" onPress={onSave} loading={saving} />}>
        <TextField label="Product name" value={name} onChangeText={setName} error={errors.name} maxLength={60} placeholder="e.g. ThinkPad X1 Carbon" autoFocus={!id} />
        <Row>
          <TextField containerStyle={{ flex: 1 }} label="Brand" value={brand} onChangeText={setBrand} maxLength={40} placeholder="e.g. Lenovo" />
          <TextField containerStyle={{ flex: 1 }} label="Price" value={price} onChangeText={setPrice} keyboardType="decimal-pad" prefix={currency.symbol} error={errors.price} placeholder="0" />
        </Row>
        <SelectField label="Category" value={cat} onChange={setCat} error={errors.cat} options={CATEGORIES.map((c) => ({ value: c.id, label: c.name, icon: c.icon, color: c.color }))} />
        <DateField label="Purchase date" value={purchaseDate} onChange={setPurchaseDate} maxDate={todayKey()} error={errors.date} />

        <SectionHeader title="Warranty" />
        <SegmentedControl value={mode} onChange={setMode} options={[{ value: 'months', label: 'Duration' }, { value: 'date', label: 'End date' }, { value: 'none', label: 'None' }]} />
        {mode === 'months' ? (
          <>
            <ChipRow>
              {MONTH_CHIPS.map((n) => (
                <Chip key={n} label={describeDuration(n)} selected={months === String(n)} onPress={() => setMonths(String(n))} />
              ))}
            </ChipRow>
            <TextField label="Warranty length" value={months} onChangeText={setMonths} keyboardType="number-pad" suffix="months" error={errors.months} />
          </>
        ) : mode === 'date' ? (
          <DateField label="Coverage ends on" value={customDate} onChange={setCustomDate} minDate={purchaseDate} error={errors.custom} />
        ) : null}
        {expiration ? (
          <AppText variant="label" tone="primary">
            Covered through {formatDate(expiration, 'long')}
          </AppText>
        ) : null}
        {mode !== 'none' ? <SegmentedControl label="Remind me before it ends" value={reminder} onChange={setReminder} options={REMINDER_OPTIONS} /> : null}

        <SectionHeader title="Details" />
        <TextField label="Store" value={store} onChangeText={setStore} maxLength={60} placeholder="Where you bought it" />
        <TextField label="Serial number" value={serial} onChangeText={setSerial} maxLength={60} autoCapitalize="characters" autoCorrect={false} />
        <TextField label="Notes" value={notes} onChangeText={setNotes} multiline maxLength={500} placeholder="Order number, support phone, what’s covered…" />
      </Screen>
    </>
  );
}
