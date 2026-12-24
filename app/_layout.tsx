import {
  DarkTheme,
  DefaultTheme,
  type ErrorBoundaryProps,
  Stack,
  ThemeProvider,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import 'react-native-reanimated';

import { darkTheme, lightTheme } from '@/constants/designSystem';
import { getTranslation, type TranslationKey } from '@/constants/i18n';
import { AppProvider, useAppContext } from '@/context/AppContext';
import { openShopDatabase } from '@/database';
import type { ShopDatabase } from '@/database/client';
import { loadSettings, type Settings } from '@/database/settings';
import { useColorScheme } from '@/hooks/useTheme';
import { ShopError } from '@/lib/errors';

function Screens() {
  const dark = useColorScheme() === 'dark';
  const theme = dark ? darkTheme : lightTheme;
  const base = dark ? DarkTheme : DefaultTheme;
  const isSetUp = useAppContext().settings.shopName !== '';

  useEffect(() => {
    // Behind the screens, for example while a page slides in
    SystemUI.setBackgroundColorAsync(theme.background).catch(() => undefined);
  }, [theme]);

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, primary: theme.accent, background: theme.background },
      }}
    >
      <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="setup" />
        <Stack.Protected guard={isSetUp}>
          <Stack.Screen name="(main)" />
          {['checkout', 'product', 'purchase', 'shop', 'tax'].map((name) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ presentation: 'modal', animation: 'default' }}
            />
          ))}
        </Stack.Protected>
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

type Start =
  | { state: 'opening' }
  | { state: 'open'; shop: ShopDatabase; settings: Settings }
  | { state: 'failed'; reason: TranslationKey };

export default function RootLayout() {
  const [attempt, setAttempt] = useState(1);
  const [start, setStart] = useState<Start>({ state: 'opening' });

  useEffect(() => {
    let current = true;
    const open = async (): Promise<Start> => {
      try {
        const shop = await openShopDatabase();
        return { state: 'open', shop, settings: await shop.read(loadSettings) };
      } catch (error) {
        console.error(error);
        return { state: 'failed', reason: error instanceof ShopError ? error.key : 'errOpen' };
      }
    };
    open().then((result) => {
      if (current) setStart(result);
    });
    return () => {
      current = false;
    };
  }, [attempt]);

  if (start.state === 'failed') {
    return (
      <Problem
        reason={start.reason}
        onRetry={() => {
          setStart({ state: 'opening' });
          setAttempt(attempt + 1);
        }}
      />
    );
  }
  if (start.state === 'opening') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={lightTheme.accent} />
      </View>
    );
  }
  return (
    <AppProvider shop={start.shop} storedSettings={start.settings}>
      <Screens />
    </AppProvider>
  );
}

/** Shown by expo-router when a screen breaks. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <Problem reason="errOpen" onRetry={retry} />;
}

// In English: the language of the shop is in the records that did not open
function Problem({ reason, onRetry }: { reason: TranslationKey; onRetry: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{getTranslation('somethingWrong', 'en')}</Text>
      <Text style={styles.text}>{getTranslation(reason, 'en')}</Text>
      <Text style={styles.button} accessibilityRole="button" onPress={onRetry}>
        {getTranslation('tryAgain', 'en')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 16,
    backgroundColor: lightTheme.background,
  },
  title: { fontSize: 20, fontWeight: '700', color: lightTheme.text },
  text: {
    maxWidth: 420,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    color: lightTheme.textSecondary,
  },
  button: {
    overflow: 'hidden',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    fontSize: 16,
    fontWeight: '700',
    color: lightTheme.onAccent,
    backgroundColor: lightTheme.accent,
  },
});
