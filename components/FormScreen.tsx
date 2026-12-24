import { CloseIcon } from '@/components/icons';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { type Href, useRouter } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Back to where the form was opened, or to `parent` after a reload in the browser. */
export function useClose(parent: Href): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(parent));
}

interface FormScreenProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * The page for everything that is typed in. These are screens and not <Modal>s: on Android
 * a Modal is a window of its own, where the keyboard can cover the field you type in.
 */
export function FormScreen({ title, onClose, children }: FormScreenProps) {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // On an iPhone the page is a sheet below the status bar
  const paddingTop = Platform.OS === 'ios' ? 0 : insets.top;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'android' ? 'padding' : undefined}
      style={[styles.screen, { paddingTop }]}
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Pressable
          onPress={onClose}
          style={styles.close}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        >
          <CloseIcon width={22} height={22} color={theme.textSecondary} />
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: { flex: 1, backgroundColor: theme.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: theme.text },
  close: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20 },
}));
