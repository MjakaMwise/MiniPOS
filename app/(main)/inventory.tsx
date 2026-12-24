import { PlusIcon } from '@/components/icons';
import { Button, Choice, EmptyState, Message, TextInput, Thumb } from '@/components/ui';
import { shadows } from '@/constants/designSystem';
import { useAppContext } from '@/context/AppContext';
import { isLow, type Product } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { errorText, useTranslation } from '@/hooks/useTranslation';
import { searchProducts } from '@/lib/cart';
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
  const { isOwner } = useAppContext();
  const { products, allProducts, loading, addExamples } = useInventory();
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<'all' | 'low' | 'off'>('all');
  const [error, setError] = useState('');

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  const totalValue = products.reduce((sum, p) => sum + p.priceCents * p.stockQuantity, 0);
  const totalCost = products.reduce((sum, p) => sum + (p.costCents ?? 0) * p.stockQuantity, 0);
  const costsKnown = products.every((p) => p.costCents !== null || p.stockQuantity === 0);
  const lowStockCount = products.filter(isLow).length;
  const someOff = products.length < allProducts.length;
  const lists: Record<typeof show, Product[]> = {
    all: products,
    low: products.filter(isLow),
    off: allProducts.filter((p) => !p.active),
  };
  const shown = searchProducts(lists[show], query);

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
        {isOwner ? (
          <View style={[styles.summaryCard, { backgroundColor: theme.highlightSoft, flex: 2 }]}>
            <Text style={styles.summaryCardValue}>{formatMoney(totalValue)}</Text>
            <Text style={styles.summaryCardLabel}>{t('stockValue')}</Text>
            {costsKnown && totalCost > 0 ? (
              <Text style={styles.summaryCardLabel}>
                {t('stockCost')}: {formatMoney(totalCost)}
              </Text>
            ) : null}
          </View>
        ) : null}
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
      {allProducts.length > 0 ? (
        <View style={styles.filters}>
          <TextInput
            label={t('allProducts')}
            placeholder={t('searchProducts')}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            containerStyle={styles.search}
          />
          <Choice
            label={t('allProducts')}
            options={[
              { value: 'all', label: t('showAll') },
              { value: 'low', label: t('showLow') },
              ...(isOwner && someOff ? [{ value: 'off' as const, label: t('showOff') }] : []),
            ]}
            value={show}
            onChange={setShow}
          />
        </View>
      ) : null}
      <FlatList
        data={shown}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const low = isLow(item);
          return (
            <Pressable
              style={styles.productRow}
              disabled={!isOwner}
              accessibilityRole={isOwner ? 'button' : undefined}
              accessibilityLabel={isOwner ? `${t('editProduct')}: ${item.name}` : undefined}
              onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
            >
              <Thumb name={item.name} size={50} />
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productCategory}>{item.category || t('noCategory')}</Text>
              </View>
              <View style={styles.productRight}>
                <Text style={styles.productPrice}>{formatMoney(item.priceCents)}</Text>
                <View style={[styles.stockBadge, low && styles.stockBadgeLow]}>
                  <Text style={[styles.stockBadgeText, low && styles.stockBadgeLowText]}>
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
          allProducts.length > 0 ? (
            <EmptyState icon="📦" title={query.trim() ? t('noProductsFound') : t('nothingHere')} />
          ) : !isOwner ? (
            <EmptyState icon="📦" title={t('noProducts')} />
          ) : (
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
          )
        }
      />

      {/* ── ADD ── */}
      {isOwner ? (
        <Pressable
          style={styles.fab}
          onPress={() => router.push('/product')}
          accessibilityRole="button"
          accessibilityLabel={t('addProduct')}
        >
          <PlusIcon width={28} height={28} color={theme.onAccent} />
        </Pressable>
      ) : null}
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
  filters: { paddingHorizontal: 20, marginBottom: 6 },
  search: { marginBottom: 10 },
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
