import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { StatusBadge } from '@/components/ProductRow';
import { AppText, Badge, Button, Card, Divider, EmptyState, IconButton, IconCircle, LoadingView, ProgressBar, Row, Screen, SectionHeader } from '@/components/ui';
import { category } from '@/constants/categories';
import { addAttachment, deleteAttachmentRow, deleteProduct, getProduct, listAttachments } from '@/db/repositories';
import { coverageUsed, daysLeft, describeDuration, fileKind, warrantyStatus } from '@/features/warranty';
import { useFocusData } from '@/hooks/useAsync';
import { useCurrency, useSoonDays } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { formatDate, todayKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { addDocument, addPhoto, deleteProductFiles, deleteStoredFile, fileExists, openAttachment, resolveFile, type AddResult } from '@/services/attachments';
import { cancelNotification } from '@/services/notifications';
import { useTheme } from '@/theme/ThemeProvider';
import type { Attachment } from '@/types/models';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, gap: 12 }}>
      <AppText tone="muted">{label}</AppText>
      <AppText style={{ flexShrink: 1, textAlign: 'right' }} selectable>
        {value}
      </AppText>
    </View>
  );
}

export default function ProductDetails() {
  const db = useSQLiteContext();
  const { colors, radius } = useTheme();
  const { code } = useCurrency();
  const [soon] = useSoonDays();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [busy, setBusy] = useState(false);
  const { data, loading, reload } = useFocusData(async () => {
    const p = await getProduct(db, id);
    if (!p) return null;
    const atts = await listAttachments(db, id);
    return { p, atts: atts.map((a) => ({ ...a, exists: fileExists(a.localFileUri) })) };
  }, [db, id]);

  if (loading) return <LoadingView />;
  if (!data) return <Screen><EmptyState icon="alert-circle-outline" title="Product not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const { p, atts } = data;
  const today = todayKey();
  const status = warrantyStatus(p.warrantyExpirationDate, today, soon);
  const left = daysLeft(p.warrantyExpirationDate, today);
  const c = category(p.category);

  const handle = async (fn: () => Promise<AddResult>) => {
    setBusy(true);
    try {
      const r = await fn();
      if (r.ok) {
        await addAttachment(db, { productId: id, ...r.file });
        await reload();
      } else if (r.reason === 'denied') notify('Camera access needed', 'Allow camera access in system settings, or attach a photo from your library.');
      else if (r.reason === 'error') notify('Could not attach file', r.message);
    } finally {
      setBusy(false);
    }
  };

  const open = async (a: Attachment & { exists: boolean }) => {
    if (!a.exists) return notify('File missing', 'This file is no longer on the device. You can remove it and attach it again.');
    if (fileKind(a.fileType) === 'image') return router.push({ pathname: '/product/image', params: { path: a.localFileUri, name: a.fileName, type: a.fileType } });
    const r = await openAttachment(a.localFileUri, a.fileName, a.fileType);
    if (r === 'unsupported') notify('Can’t open this file', 'No app on this device can display it.');
  };

  const remove = async (a: Attachment) => {
    if (!(await confirmDestructive('Remove attachment?', `${a.fileName} will be deleted from this device.`, 'Remove'))) return;
    deleteStoredFile(a.localFileUri);
    await deleteAttachmentRow(db, a.id);
    await reload();
  };

  return (
    <>
      <Stack.Screen options={{ title: p.name, headerRight: () => <IconButton icon="create-outline" accessibilityLabel="Edit product" onPress={() => router.push({ pathname: '/product/edit', params: { id } })} /> }} />
      <Screen>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconCircle icon={c.icon} color={c.color} size={52} />
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{p.name}</AppText>
              <AppText variant="caption" tone="muted">
                {[p.brand, c.name].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <StatusBadge expiration={p.warrantyExpirationDate} />
          </View>
          {p.warrantyExpirationDate ? (
            <View style={{ marginTop: 16, gap: 8 }}>
              <ProgressBar value={coverageUsed(p.purchaseDate, p.warrantyExpirationDate, today)} color={status === 'expired' ? colors.danger : status === 'expiring' ? colors.warning : colors.success} />
              <AppText variant="label" tone={status === 'expired' ? 'danger' : status === 'expiring' ? 'warning' : 'default'}>
                {status === 'expired'
                  ? `Expired ${formatDate(p.warrantyExpirationDate)} (${-left!} day${left === -1 ? '' : 's'} ago)`
                  : `Covered through ${formatDate(p.warrantyExpirationDate)} · ${left} day${left === 1 ? '' : 's'} left`}
              </AppText>
            </View>
          ) : (
            <AppText tone="muted" style={{ marginTop: 12 }}>
              No warranty recorded for this product.
            </AppText>
          )}
        </Card>

        <Card>
          <Field label="Purchased" value={formatDate(p.purchaseDate, 'long')} />
          <Divider />
          <Field label="Price" value={p.purchasePrice ? formatMoney(p.purchasePrice, code) : '—'} />
          <Divider />
          <Field label="Warranty" value={p.warrantyMonths ? describeDuration(p.warrantyMonths) : p.warrantyExpirationDate ? 'Custom end date' : 'None'} />
          <Divider />
          <Field label="Store" value={p.storeName || '—'} />
          <Divider />
          <Field label="Serial number" value={p.serialNumber || '—'} />
          <Divider />
          <Field label="Reminder" value={p.reminderDaysBefore < 0 || !p.warrantyExpirationDate ? 'Off' : `${p.reminderDaysBefore} days before + on the last day`} />
          {p.notes ? (
            <>
              <Divider />
              <AppText tone="muted" style={{ paddingTop: 10 }}>
                Notes
              </AppText>
              <AppText selectable>{p.notes}</AppText>
            </>
          ) : null}
        </Card>

        <SectionHeader title={`Documents (${atts.length})`} />
        <Row>
          <Button title="Camera" size="sm" variant="secondary" icon="camera-outline" style={{ flex: 1 }} disabled={busy} onPress={() => handle(() => addPhoto(id, 'camera'))} />
          <Button title="Photo" size="sm" variant="secondary" icon="image-outline" style={{ flex: 1 }} disabled={busy} onPress={() => handle(() => addPhoto(id, 'library'))} />
          <Button title="File / PDF" size="sm" variant="secondary" icon="document-outline" style={{ flex: 1 }} disabled={busy} onPress={() => handle(() => addDocument(id))} />
        </Row>
        {atts.length === 0 ? (
          <AppText variant="caption" tone="muted">
            Attach the receipt, invoice or warranty card. Files are copied into the app and stay on this device.
          </AppText>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {atts.map((a) => {
              const kind = fileKind(a.fileType);
              return (
                <View key={a.id} style={{ width: '31%', minWidth: 96, gap: 4 }}>
                  <Pressable
                    onPress={() => void open(a)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${a.fileName}${a.exists ? '' : ', file missing'}`}
                    style={{ aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: a.exists ? colors.border : colors.danger }}
                  >
                    {a.exists && kind === 'image' ? (
                      <Image source={{ uri: resolveFile(a.localFileUri).uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    ) : (
                      <Ionicons name={!a.exists ? 'alert-circle' : kind === 'pdf' ? 'document-text' : 'document'} size={34} color={a.exists ? colors.primary : colors.danger} />
                    )}
                  </Pressable>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>
                      {a.fileName}
                    </AppText>
                    <IconButton icon="trash-outline" size={16} accessibilityLabel={`Remove ${a.fileName}`} onPress={() => void remove(a)} />
                  </View>
                  {!a.exists ? <Badge label="Missing" tone="danger" /> : null}
                </View>
              );
            })}
          </View>
        )}

        <Button
          title="Delete product"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (!(await confirmDestructive('Delete product?', `${p.name} and its ${atts.length} attachment${atts.length === 1 ? '' : 's'} will be removed from this device.`))) return;
            for (const n of p.notificationIds) await cancelNotification(n);
            deleteProductFiles(id);
            await deleteProduct(db, id);
            router.back();
          }}
        />
      </Screen>
    </>
  );
}
