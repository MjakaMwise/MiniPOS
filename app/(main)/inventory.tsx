import { PlusIcon } from '@/components/icons';
import { Button, EmptyState, Message, Thumb } from '@/components/ui';
import { shadows } from '@/constants/designSystem';
import { LOW_STOCK } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { errorText, useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function InventoryScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const { products, loading, addExamples } = useInventory();
  const [error, setError] = useState('');

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  const totalValue = products.reduce((sum, p) => sum + p.priceCents * p.stockQuantity, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity < LOW_STOCK).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {t('inventory')}
        </Text>
        <Text style={styles.headerSubtitle}>{t('productCount', { count: products.length })}</Text>
      </View>

      {/* ── SUMMARY CARDS ── */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: theme.highlightSoft, flex: 2 }]}>
          <Text style={styles.summaryCardValue}>{formatMoney(totalValue)}</Text>
          <Text style={styles.summaryCardLabel}>{t('stockValue')}</Text>
        </View>
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: lowStockCount > 0 ? theme.warningSoft : theme.positiveSoft },
          ]}
        >
          <Text style={styles.summaryCardValue}>{lowStockCount}</Text>
          <Text style={styles.summaryCardLabel}>{t('lowStock')}</Text>
        </View>
      </View>

      {/* ── PRODUCT LIST ── */}
      <Text style={styles.listHeader}>{t('allProducts')}</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const isLow = item.stockQuantity < LOW_STOCK;
          return (
            <Pressable
              style={styles.productRow}
              accessibilityRole="button"
              accessibilityLabel={`${t('editProduct')}: ${item.name}`}
              onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
            >
              <Thumb name={item.name} size={50} />
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productCategory}>{item.category || t('noCategory')}</Text>
              </View>
              <View style={styles.productRight}>
                <Text style={styles.productPrice}>{formatMoney(item.priceCents)}</Text>
                <View style={[styles.stockBadge, isLow && styles.stockBadgeLow]}>
                  <Text style={[styles.stockBadgeText, isLow && styles.stockBadgeLowText]}>
                    {item.stockQuantity === 0
                      ? t('soldOut')
                      : t('leftInStock', { count: item.stockQuantity })}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View>
            <EmptyState icon="📦" title={t('noProducts')} hint={t('noProductsHint')} />
            <View style={styles.examples}>
              <Button
                title={t('addExamples')}
                variant="secondary"
                onPress={() => addExamples().catch((e) => setError(errorText(e, t)))}
              />
              <Text style={styles.examplesHint}>{t('addExamplesHint')}</Text>
              {error ? <Message text={error} /> : null}
            </View>
          </View>
        }
      />

      {/* ── ADD ── */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/product')}
        accessibilityRole="button"
        accessibilityLabel={t('addProduct')}
      >
        <PlusIcon width={28} height={28} color={theme.onAccent} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { justifyContent: 'center', alignItems: 'center' },

  // Header
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: theme.text, marginBottom: 2 },
  headerSubtitle: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },

  // Summary cards
  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 14 },
  summaryCardValue: { fontSize: 19, fontWeight: '800', color: theme.text, marginBottom: 4 },
  summaryCardLabel: { fontSize: 12, fontWeight: '500', color: theme.textSecondary },

  // List
  listHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  list: { flex: 1 },
  // Room below the last product, so the + button never hides it
  listContent: { paddingHorizontal: 20, paddingBottom: 90 },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 3 },
  productCategory: { fontSize: 13, color: theme.textMuted, fontWeight: '500' },
  productRight: { alignItems: 'flex-end', gap: 6 },
  productPrice: { fontSize: 15, fontWeight: '700', color: theme.text },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: theme.positiveSoft,
  },
  stockBadgeLow: { backgroundColor: theme.warningSoft },
  stockBadgeText: { fontSize: 12, fontWeight: '700', color: theme.positive },
  stockBadgeLowText: { color: theme.warning },

  // Empty
  examples: { alignItems: 'center', gap: 10, paddingHorizontal: 20 },
  examplesHint: { fontSize: 13, lineHeight: 19, color: theme.textMuted, textAlign: 'center' },

  // Add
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
