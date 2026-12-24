import { ArrowRightIcon, BoxesIcon, ChartIcon, PackageIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { APP_NAME } from '@/constants/i18n';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const slides = [
  { Icon: ChartIcon, title: 'sellQuickly', text: 'sellQuicklyDesc' },
  { Icon: BoxesIcon, title: 'stockControl', text: 'stockControlDesc' },
  { Icon: PackageIcon, title: 'managePurchases', text: 'managePurchasesDesc' },
] as const;

export default function OnboardingScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const { Icon, title, text } = slides[current];
  const isLast = current === slides.length - 1;
  const finish = () => router.replace('/setup');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>{APP_NAME}</Text>
        <Button title={t('skip')} variant="secondary" size="small" onPress={finish} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Icon width={120} height={120} color={theme.accent} />
        <Text style={styles.slideTitle}>{t(title)}</Text>
        <Text style={styles.slideText}>{t(text)}</Text>
        <View style={styles.dots}>
          {slides.map((slide, index) => (
            <View key={slide.title} style={[styles.dot, index === current && styles.activeDot]} />
          ))}
        </View>
      </ScrollView>

      <Button
        title={isLast ? t('getStarted') : t('next')}
        size="large"
        onPress={() => (isLast ? finish() : setCurrent(current + 1))}
        icon={isLast ? undefined : <ArrowRightIcon color={theme.onAccent} />}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: 16,
    backgroundColor: theme.background,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontSize: 24, fontWeight: '700', color: theme.accent },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.text,
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 16,
  },
  slideText: {
    fontSize: 16,
    lineHeight: 24,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
  },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.border },
  activeDot: { width: 24, backgroundColor: theme.accent },
}));
