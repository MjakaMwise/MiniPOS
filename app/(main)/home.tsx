import { Thumb } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { LOW_STOCK } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useSales } from '@/hooks/useSales';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const { shopName } = useAppContext().settings;
  const { products, loading } = useInventory();
  const { todayCents, weekCents } = useSales();
  const { purchases } = usePurchases();

  const lowStockItems = products.filter((p) => p.stockQuantity < LOW_STOCK);
  const recentPurchases = purchases.slice(0, 5);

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
        <Text style={styles.greeting}>{t('greeting')} 👋</Text>
        <Text style={styles.shopName} accessibilityRole="header">
          {shopName}
        </Text>
        <Text style={styles.headerSub}>{t('dashboard')}</Text>
      </View>

      {/* Sales overview cards */}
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

      {/* Recent Purchases */}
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
    </ScrollView>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { justifyContent: 'center', alignItems: 'center' },

  // Header
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
  greeting: { fontSize: 14, color: theme.textMuted, fontWeight: '500', marginBottom: 4 },
  shopName: { fontSize: 26, fontWeight: '800', color: theme.text, marginBottom: 2 },
  headerSub: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },

  // Stats
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 24 },
  statCard: { flex: 1, borderRadius: 18, padding: 14 },
  statLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, marginBottom: 8 },
  statValue: { fontSize: 19, fontWeight: '800', color: theme.text, marginBottom: 4 },
  statSub: { fontSize: 12, color: theme.textSecondary, fontWeight: '500' },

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
