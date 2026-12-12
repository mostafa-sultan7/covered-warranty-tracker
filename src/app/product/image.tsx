import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { fileExists, openAttachment, resolveFile } from '@/services/attachments';
import { useTheme } from '@/theme/ThemeProvider';

export default function ImageViewer() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { path, name, type } = useLocalSearchParams<{ path: string; name: string; type: string }>();
  const [failed, setFailed] = useState(false);
  const exists = path ? fileExists(path) : false;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: name ?? 'Attachment' }} />
      {!exists || failed ? (
        <EmptyState icon="alert-circle-outline" title="Can’t show this file" message="It may have been deleted. Remove it from the product and attach it again." actionLabel="Back" onAction={() => router.back()} />
      ) : (
        <>
          <Image source={{ uri: resolveFile(path).uri }} style={{ flex: 1 }} resizeMode="contain" onError={() => setFailed(true)} accessibilityLabel={name} />
          <View style={{ padding: spacing.lg, paddingBottom: spacing.lg + insets.bottom }}>
            <Button
              title="Open in another app"
              variant="secondary"
              icon="share-outline"
              onPress={async () => {
                const r = await openAttachment(path, name ?? 'Attachment', type ?? 'image/jpeg');
                if (r !== 'opened') notify('Can’t open this file');
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}
