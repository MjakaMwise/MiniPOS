import { PlusIcon } from '@/components/icons';
import { EmptyState, Thumb } from '@/components/ui';
import { shadows } from '@/constants/designSystem';
import { formatDate } from '@/constants/i18n';
import { usePurchases } from '@/hooks/usePurchases';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PurchasesScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, language } = useTranslation();
  const { purchases } = usePurchases();
  const totalSpent = purchases.reduce((sum, p) => sum + (p.cancelledAt === null ? p.totalCents : 0), 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {t('purchases')}
        </Text>
      </View>

      {/* Summary */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: theme.highlightSoft }]}>
          <Text style={styles.summaryCardValue}>
            {purchases.filter((p) => p.cancelledAt === null).length}
          </Text>
          <Text style={styles.summaryCardLabel}>{t('totalOrders')}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: theme.accentSoft, flex: 2 }]}>
          <Text style={styles.summaryCardValue}>{formatMoney(totalSpent)}</Text>
          <Text style={styles.summaryCardLabel}>{t('totalSpent')}</Text>
        </View>
      </View>

      {/* List */}
      <Text style={styles.listTitle}>{t('allPurchases')}</Text>
      <FlatList
        data={purchases}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable
            style={styles.purchaseRow}
            onPress={() => router.push({ pathname: '/delivery', params: { id: item.id } })}
            accessibilityRole="button"
            accessibilityLabel={t('delivery', { number: item.id })}
          >
            <Thumb name={item.supplierName} />
            <View style={styles.purchaseInfo}>
              <Text style={styles.purchaseSupplier}>{item.supplierName}</Text>
              <Text style={styles.purchaseDate}>{formatDate(item.createdAt, language)}</Text>
              {item.notes ? <Text style={styles.purchaseNotes}>{item.notes}</Text> : null}
            </View>
            <View style={styles.purchaseRight}>
              <Text
                style={[styles.purchaseAmount, item.cancelledAt !== null && styles.purchaseCancelled]}
              >
                {formatMoney(item.totalCents)}
              </Text>
              <View style={styles.itemsBadge}>
                <Text style={styles.itemsText}>
                  {item.cancelledAt === null
                    ? t('itemsCount', { count: item.itemCount })
                    : t('cancelled')}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState icon="🚚" title={t('noPurchases')} hint={t('noPurchasesHint')} />
        }
      />

      {/* Add */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/purchase')}
        accessibilityRole="button"
        accessibilityLabel={t('recordPurchase')}
      >
        <PlusIcon width={28} height={28} color={theme.onAccent} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: theme.text },

  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 14 },
  summaryCardValue: { fontSize: 19, fontWeight: '800', color: theme.text, marginBottom: 4 },
  summaryCardLabel: { fontSize: 12, fontWeight: '500', color: theme.textSecondary },

  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  list: { flex: 1 },
  // Room below the last purchase, so the + button never hides it
  listContent: { paddingHorizontal: 20, paddingBottom: 90 },
  purchaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  purchaseInfo: { flex: 1 },
  purchaseSupplier: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 3 },
  purchaseDate: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },
  purchaseNotes: { fontSize: 13, color: theme.textSecondary, marginTop: 3 },
  purchaseRight: { alignItems: 'flex-end', gap: 6 },
  purchaseCancelled: { textDecorationLine: 'line-through', color: theme.textMuted },
  purchaseAmount: { fontSize: 15, fontWeight: '700', color: theme.text },
  itemsBadge: {
    backgroundColor: theme.highlightSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  itemsText: { fontSize: 12, fontWeight: '700', color: theme.highlight },

  fab: {
    position: 'absolute',
    bottom: 16,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: theme.accent,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.lg,
  },
}));
