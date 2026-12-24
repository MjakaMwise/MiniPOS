import { Button, Thumb } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { isLow } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useSales } from '@/hooks/useSales';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A sale this much newer than the last backup file brings a reminder. */
const BACKUP_EVERY_MS = 24 * 60 * 60_000;

export default function HomeScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { settings, user, isOwner, lock } = useAppContext();
  const { products, loading } = useInventory();
  const lowStockItems = products.filter(isLow);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingTop: insets.top }}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.greetingRow}>
          <Text style={styles.greeting}>
            {t('greeting')}, {user?.name} 👋
          </Text>
          <Button title={t('lock')} variant="secondary" size="small" onPress={lock} />
        </View>
        <Text style={styles.shopName} accessibilityRole="header">
          {settings.shopName}
        </Text>
        <Text style={styles.headerSub}>{t('dashboard')}</Text>
      </View>

      {isOwner ? <SalesOverview /> : null}

      {/* Low Stock Alerts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('lowStockAlerts')}</Text>
          {lowStockItems.length > 0 && (
            <View style={styles.lowBadge}>
              <Text style={styles.lowBadgeText}>{lowStockItems.length}</Text>
            </View>
          )}
        </View>
        {lowStockItems.map((item) => (
          <View key={item.id} style={styles.row}>
            <Thumb name={item.name} />
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowSub}>{t('leftInStock', { count: item.stockQuantity })}</Text>
            </View>
            <View style={styles.lowBadge}>
              <Text style={styles.lowBadgeText}>
                {item.stockQuantity === 0 ? t('soldOut') : t('low')}
              </Text>
            </View>
          </View>
        ))}
        {lowStockItems.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              {products.length > 0 ? `✅  ${t('noAlerts')}` : t('noProducts')}
            </Text>
          </View>
        )}
      </View>

      {isOwner ? <RecentPurchases /> : null}
    </ScrollView>
  );
}

/** For the owner: the totals, the way to the results, and a word when no backup has the newest sales. */
function SalesOverview() {
  const styles = useStyles();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const { lastBackupAt } = useAppContext().settings;
  const { todayCents, weekCents, lastSaleAt } = useSales();
  const backupDue = lastSaleAt !== null && lastSaleAt > lastBackupAt + BACKUP_EVERY_MS;

  return (
    <>
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: theme.highlightSoft }]}>
          <Text style={styles.statLabel}>{t('today')}</Text>
          <Text style={styles.statValue}>{formatMoney(todayCents)}</Text>
          <Text style={styles.statSub}>{t('sales')}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: theme.accentSoft }]}>
          <Text style={styles.statLabel}>{t('thisWeek')}</Text>
          <Text style={styles.statValue}>{formatMoney(weekCents)}</Text>
          <Text style={styles.statSub}>{t('sales')}</Text>
        </View>
      </View>
      <View style={styles.links}>
        <Button title={t('results')} onPress={() => router.push('/results')} style={styles.half} />
        <Button
          title={t('pastSales')}
          variant="secondary"
          onPress={() => router.push('/history')}
          style={styles.half}
        />
      </View>
      {backupDue ? (
        <View style={styles.backup}>
          <Text style={styles.backupText}>{t('backupDue')}</Text>
          <Button title={t('backup')} size="small" onPress={() => router.push('/backup')} />
        </View>
      ) : null}
    </>
  );
}

function RecentPurchases() {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const { purchases } = usePurchases();
  const recentPurchases = purchases.filter((p) => p.cancelledAt === null).slice(0, 5);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('recentPurchases')}</Text>
      </View>
      {recentPurchases.map((purchase) => (
        <View key={purchase.id} style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>{purchase.supplierName}</Text>
            <Text style={styles.rowSub}>{formatDate(purchase.createdAt, language)}</Text>
          </View>
          <View style={styles.rowRight}>
            <Text style={styles.rowAmount}>{formatMoney(purchase.totalCents)}</Text>
            <View style={styles.itemsBadge}>
              <Text style={styles.itemsText}>
                {t('itemsCount', { count: purchase.itemCount })}
              </Text>
            </View>
          </View>
        </View>
      ))}
      {recentPurchases.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyCardText}>{t('noPurchases')}</Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { justifyContent: 'center', alignItems: 'center' },

  // Header
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  greeting: { flex: 1, fontSize: 14, color: theme.textMuted, fontWeight: '500' },
  shopName: { fontSize: 26, fontWeight: '800', color: theme.text, marginBottom: 2 },
  headerSub: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },

  // Stats
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 12 },
  statCard: { flex: 1, borderRadius: 18, padding: 14 },
  statLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, marginBottom: 8 },
  statValue: { fontSize: 19, fontWeight: '800', color: theme.text, marginBottom: 4 },
  statSub: { fontSize: 12, color: theme.textSecondary, fontWeight: '500' },

  links: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginBottom: 24 },
  half: { flex: 1 },
  backup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 14,
    borderRadius: 14,
    backgroundColor: theme.warningSoft,
  },
  backupText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600', color: theme.warning },

  // Sections
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 2 },
  rowSub: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },
  rowRight: { alignItems: 'flex-end', gap: 6 },
  rowAmount: { fontSize: 15, fontWeight: '700', color: theme.text },
  lowBadge: {
    backgroundColor: theme.warningSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  lowBadgeText: { fontSize: 12, fontWeight: '700', color: theme.warning },
  itemsBadge: {
    backgroundColor: theme.highlightSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  itemsText: { fontSize: 12, fontWeight: '700', color: theme.highlight },
  emptyCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 16, alignItems: 'center' },
  emptyCardText: { fontSize: 14, color: theme.textMuted, fontWeight: '500' },
}));
