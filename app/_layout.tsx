import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { DatabaseProvider } from '@nozbe/watermelondb/react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AppProvider } from '@/context/AppContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { database, seedDatabase } from '@/database';

function RootLayoutContent() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    seedDatabase().catch((err) => console.warn('[DB] Seed error:', err));
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen 
          name="index" 
          options={{ animation: 'none' }}
        />
        <Stack.Screen 
          name="onboarding" 
          options={{ animation: 'none' }}
        />
        <Stack.Screen 
          name="auth/login" 
          options={{ animation: 'none' }}
        />
        <Stack.Screen 
          name="auth/signup" 
          options={{ animation: 'none' }}
        />
        <Stack.Screen 
          name="(main)" 
          options={{ animation: 'none' }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <DatabaseProvider database={database}>
      <AppProvider>
        <RootLayoutContent />
      </AppProvider>
    </DatabaseProvider>
  );
}

