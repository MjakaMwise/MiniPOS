import { ChevronRightIcon } from '@/components/icons';
import { Choice, Message } from '@/components/ui';
import { formatDate, languages } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import type { Settings } from '@/database/settings';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { errorText, useTranslation } from '@/hooks/useTranslation';
import { formatRate } from '@/lib/money';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, language } = useTranslation();
  const { settings, updateSettings, user } = useAppContext();
  const [error, setError] = useState('');

  const change = (changes: Partial<Settings>) => {
    setError('');
    updateSettings(changes).catch((e) => setError(errorText(e, t)));
  };

  const taxText = {
    none: t('taxNone'),
    included: `${formatRate(settings.taxRate)} · ${t('taxModeIncluded')}`,
    added: `${formatRate(settings.taxRate)} · ${t('taxModeAdded')}`,
  }[settings.taxMode];

  const menuItems = [
    { href: '/shop', title: t('shopDetails'), subtitle: settings.shopName, emoji: '🏪' },
    { href: '/tax', title: t('tax'), subtitle: taxText, emoji: '🧾' },
    { href: '/people', title: t('people'), subtitle: user?.name ?? '', emoji: '🔑' },
    {
      href: '/backup',
      title: t('backup'),
      subtitle: settings.lastBackupAt
        ? t('backupLast', { date: formatDate(settings.lastBackupAt, language) })
        : t('backupNever'),
      emoji: '💾',
    },
  ] as const;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingTop: insets.top }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {t('settings')}
        </Text>
        <Text style={styles.headerSubtitle}>{t('manageStore')}</Text>
      </View>

      <View style={styles.section}>
        {menuItems.map((item) => (
          <Pressable
            key={item.href}
            style={styles.menuCard}
            onPress={() => router.push(item.href)}
            accessibilityRole="button"
          >
            <Text style={styles.menuEmoji}>{item.emoji}</Text>
            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>
            <ChevronRightIcon color={theme.textMuted} />
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('language')}</Text>
        <Choice
          label={t('language')}
          options={languages.map(({ code, name }) => ({ value: code, label: name }))}
          value={settings.language}
          onChange={(language) => change({ language })}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('appearance')}</Text>
        <Choice
          label={t('appearance')}
          options={[
            { value: 'light', label: t('themeLight') },
            { value: 'dark', label: t('themeDark') },
            { value: 'system', label: t('themeSystem') },
          ]}
          value={settings.themeMode}
          onChange={(themeMode) => change({ themeMode })}
        />
        {error ? <Message text={error} /> : null}
      </View>

      <Text style={styles.dataNote}>{t('dataNote')}</Text>
    </ScrollView>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: theme.text, marginBottom: 4 },
  headerSubtitle: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },

  section: { paddingHorizontal: 20, marginBottom: 28 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 12 },

  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  menuEmoji: { fontSize: 28 },
  menuText: { flex: 1 },
  menuTitle: { fontSize: 16, fontWeight: '700', color: theme.text, marginBottom: 2 },
  menuSubtitle: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },

  dataNote: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    fontSize: 13,
    lineHeight: 19,
    color: theme.textMuted,
  },
}));
