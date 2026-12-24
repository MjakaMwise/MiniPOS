import React from 'react';
import { KeyboardAvoidingView, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_NAME } from '@/constants/i18n';
import { makeStyles } from '@/hooks/useTheme';

/** The pages before somebody is signed in. */
export function StartScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>{APP_NAME}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: { flex: 1, backgroundColor: theme.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 20,
  },
  logo: { fontSize: 30, fontWeight: '700', color: theme.accent, textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: theme.text, marginTop: 32, marginBottom: 12 },
}));
