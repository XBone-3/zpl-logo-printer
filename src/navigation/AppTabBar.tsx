import React from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppTab } from './types';

interface AppTabBarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

const TABS: Array<{ key: AppTab; label: string }> = [
  { key: 'print', label: 'Print' },
  { key: 'printers', label: 'Printers' },
  { key: 'history', label: 'History' },
  { key: 'settings', label: 'Settings' },
];

export const AppTabBar = React.memo(function ({ activeTab, onTabChange }: AppTabBarProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}>
      {TABS.map(tab => {
        const active = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onTabChange(tab.key)}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.6 : 1 }]}>
            <Text
              style={[
                styles.label,
                { color: active ? colors.activeText : colors.inactiveText },
              ]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const lightColors = {
  background: '#FFFFFF',
  border: '#E0E0E0',
  activeText: '#0057B8',
  inactiveText: '#666666',
};

const darkColors = {
  background: '#111111',
  border: '#333333',
  activeText: '#5AA9FF',
  inactiveText: '#AAAAAA',
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
