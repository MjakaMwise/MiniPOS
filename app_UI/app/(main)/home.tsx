import { AlertIcon } from '@/components/icons';
import { Badge, Card } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { useSales } from '@/hooks/useSales';
import { usePurchases } from '@/hooks/usePurchases';
import { Platform, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';

export default function HomeScreen() {
  const { language, shopName } = useAppContext();
  const { products, loading } = useInventory();
  const { todayTotal, weekTotal } = useSales();
  const { purchases } = usePurchases();

  const lowStockItems = products.filter((p) => p.stockQuantity < 10);
  const recentPurchases = purchases.slice(0, 5);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const thumbColors = (name: string) => {
    const bgs = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE'];
    const texts = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6'];
    const i = (name.charCodeAt(0) + name.length) % bgs.length;
    return { bg: bgs[i], text: texts[i] };
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Good day 👋</Text>
        <Text style={styles.shopName}>{shopName}</Text>
        <Text style={styles.headerSub}>{getTranslation('dashboard', language)}</Text>
      </View>

      {/* Sales overview cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#EEF7D0' }]}>
          <Text style={styles.statLabel}>Today</Text>
          <Text style={styles.statValue}>${todayTotal.toFixed(2)}</Text>
          <Text style={styles.statSub}>Sales</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#DBEAFE' }]}>
          <Text style={styles.statLabel}>This Week</Text>
          <Text style={styles.statValue}>${weekTotal.toFixed(2)}</Text>
          <Text style={styles.statSub}>Total</Text>
        </View>
      </View>

      {/* Low Stock Alerts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{getTranslation('lowStockAlerts', language)}</Text>
          {lowStockItems.length > 0 && (
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>{lowStockItems.length}</Text>
            </View>
          )}
        </View>
        {lowStockItems.length > 0 ? (
          lowStockItems.map((item) => {
            const { bg, text } = thumbColors(item.name);
            return (
              <View key={item.id} style={styles.alertCard}>
                <View style={[styles.alertThumb, { backgroundColor: bg }]}>
                  <Text style={[styles.alertThumbText, { color: text }]}>
                    {item.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.alertInfo}>
                  <Text style={styles.alertName}>{item.name}</Text>
                  <Text style={styles.alertDesc}>{item.stockQuantity} left in stock</Text>
                </View>
                <View style={styles.alertWarnBadge}>
                  <Text style={styles.alertWarnText}>Low</Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>✅  All stock levels are healthy</Text>
          </View>
        )}
      </View>

      {/* Recent Purchases */}
      <View style={[styles.section, { marginBottom: 32 }]}>
        <Text style={styles.sectionTitle}>{getTranslation('recentPurchases', language)}</Text>
        {recentPurchases.length > 0 ? (
          recentPurchases.map((purchase) => (
            <View key={purchase.id} style={styles.purchaseCard}>
              <View style={styles.purchaseLeft}>
                <Text style={styles.purchaseSupplier}>{purchase.supplierName}</Text>
                <Text style={styles.purchaseDate}>{purchase.createdAt.toLocaleDateString()}</Text>
              </View>
              <View style={styles.purchaseRight}>
                <Text style={styles.purchaseAmount}>${purchase.totalAmount.toFixed(2)}</Text>
                <View style={styles.purchaseItemsBadge}>
                  <Text style={styles.purchaseItemsText}>
                    {purchase.itemCount} {getTranslation('items', language)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>No purchases yet</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const ACCENT = colors.accent;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  centered: { justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 16 : 14,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
  },
  greeting: { fontSize: 14, color: '#9CA3AF', fontWeight: '500', marginBottom: 4 },
  shopName: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 2, letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },

  // Stats
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 24 },
  statCard: { flex: 1, borderRadius: 18, padding: 18 },
  statLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginBottom: 8 },
  statValue: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 4, letterSpacing: -0.5 },
  statSub: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },

  // Section
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 12 },
  alertBadge: {
    backgroundColor: '#FEF3C7', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3,
    marginBottom: 12,
  },
  alertBadgeText: { fontSize: 12, fontWeight: '700', color: '#92400E' },

  // Alert items
  alertCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  alertThumb: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  alertThumbText: { fontSize: 16, fontWeight: '700' },
  alertInfo: { flex: 1 },
  alertName: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 2 },
  alertDesc: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  alertWarnBadge: {
    backgroundColor: '#FEF3C7', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
  },
  alertWarnText: { fontSize: 12, fontWeight: '700', color: '#92400E' },

  // Empty card
  emptyCard: {
    backgroundColor: '#F9FAFB', borderRadius: 14, padding: 16, alignItems: 'center',
  },
  emptyCardText: { fontSize: 14, color: '#9CA3AF', fontWeight: '500' },

  // Purchase cards
  purchaseCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  purchaseLeft: { flex: 1 },
  purchaseSupplier: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 3 },
  purchaseDate: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  purchaseRight: { alignItems: 'flex-end', gap: 6 },
  purchaseAmount: { fontSize: 15, fontWeight: '700', color: '#111827' },
  purchaseItemsBadge: {
    backgroundColor: '#EEF7D0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3,
  },
  purchaseItemsText: { fontSize: 11, fontWeight: '700', color: '#3D7C00' },
});
