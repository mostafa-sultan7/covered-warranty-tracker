import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: tabIcon('shield-checkmark') }} />
      <Tabs.Screen name="products" options={{ title: 'My products', tabBarLabel: 'Products', tabBarIcon: tabIcon('cube') }} />
      <Tabs.Screen name="calendar" options={{ title: 'Warranty calendar', tabBarLabel: 'Calendar', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
