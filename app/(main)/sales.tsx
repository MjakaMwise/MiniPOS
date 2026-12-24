import { BarcodeScanner } from '@/components/BarcodeScanner';
import { BarcodeIcon, CloseIcon, SearchIcon, TrashIcon } from '@/components/icons';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Button, EmptyState, Message, Thumb } from '@/components/ui';
import { shadows } from '@/constants/designSystem';
import type { Product } from '@/database/products';
import { useCart } from '@/hooks/useCart';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { searchProducts, type CartLine } from '@/lib/cart';
import { calculateSale, formatMoney } from '@/lib/money';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SalesScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const { products, loading, lines, count, tax, addToCart, setCartQuantity } = useCart();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');

  const results = searchProducts(products, query);
  const canCheckout = lines.length > 0 && !lines.some((line) => line.tooMany);
  // A cart above the limit has no total with tax. Then this is the plain sum, and the checkout says why
  let totalCents: number;
  try {
    totalCents = calculateSale(
      lines.map((line) => ({ priceCents: line.product.priceCents, quantity: line.quantity })),
      null,
      tax
    ).totalCents;
  } catch {
    totalCents = lines.reduce((sum, line) => sum + line.lineCents, 0);
  }

  const closeSearch = () => {
    setQuery('');
    setSearching(false);
    Keyboard.dismiss();
  };

  const add = (product: Product) => {
    const inCart = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
    closeSearch();
    if (inCart >= product.stockQuantity) {
      setMessage(`${product.name}: ${t('onlyLeft', { count: product.stockQuantity })}`);
      return;
    }
    setMessage('');
    addToCart(product);
  };

  const addByBarcode = (barcode: string) => {
    const product = products.find((p) => p.barcode === barcode);
    if (product) add(product);
    else setMessage(t('scanUnknown', { code: barcode }));
  };

  // A scanner on a cable or Bluetooth types the barcode and presses Enter
  const handleEnter = () => {
    const typed = query.trim();
    const exact = products.find((p) => p.barcode === typed);
    if (typed && exact) add(exact);
    else if (typed && results.length === 1) add(results[0]);
  };

  // ── Cart by category ──
  const groups = new Map<string, CartLine[]>();
  for (const line of lines) {
    const category = line.product.category || t('noCategory');
    groups.set(category, [...(groups.get(category) ?? []), line]);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {t('pointOfSale')}
        </Text>
        {count > 0 && (
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{count}</Text>
          </View>
        )}
        <Button
          title={t('pastSales')}
          variant="secondary"
          size="small"
          onPress={() => router.push('/history')}
          style={styles.history}
        />
      </View>

      {/* ── SEARCH BAR + BARCODE ── */}
      <View style={styles.searchRow}>
        <View style={[styles.searchBar, searching && styles.searchBarActive]}>
          <SearchIcon width={18} height={18} color={theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('searchProducts')}
            accessibilityLabel={t('searchProducts')}
            placeholderTextColor={theme.textMuted}
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setSearching(true);
            }}
            onFocus={() => {
              setMessage('');
              setSearching(true);
            }}
            onSubmitEditing={handleEnter}
            submitBehavior="submit"
            autoCorrect={false}
          />
          {searching && (
            <Pressable
              onPress={closeSearch}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('close')}
            >
              <CloseIcon width={18} height={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>
        <Pressable
          style={styles.barcodeBtn}
          onPress={() => {
            closeSearch();
            setMessage('');
            setScanning(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('scanBarcode')}
        >
          <BarcodeIcon width={20} height={20} color={theme.onAccent} />
        </Pressable>
      </View>
      {message ? (
        <View style={styles.message}>
          <Message text={message} />
        </View>
      ) : null}

      {searching ? (
        /* ── SEARCH RESULTS, in place of the cart ── */
        <FlatList
          data={results}
          keyExtractor={(product) => String(product.id)}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: product }) => {
            const soldOut = product.stockQuantity === 0;
            return (
              <Pressable
                style={[styles.result, soldOut && styles.resultSoldOut]}
                onPress={() => add(product)}
                disabled={soldOut}
                accessibilityRole="button"
                accessibilityState={{ disabled: soldOut }}
              >
                <Thumb name={product.name} />
                <View style={styles.info}>
                  <Text style={styles.itemName}>{product.name}</Text>
                  <Text style={styles.itemSub}>
                    {soldOut ? t('soldOut') : t('leftInStock', { count: product.stockQuantity })}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>{formatMoney(product.priceCents)}</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            loading ? undefined : (
              <EmptyState
                icon="🔍"
                title={products.length > 0 ? t('noProductsFound') : t('noProducts')}
              />
            )
          }
        />
      ) : lines.length > 0 ? (
        /* ── CART ── */
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        >
          {[...groups].map(([category, groupLines]) => (
            <View key={category}>
              <View style={styles.categoryHeader}>
                <View style={styles.categoryDot} />
                <Text style={styles.categoryName}>{category}</Text>
              </View>
              {groupLines.map((line) => (
                <View key={line.productId} style={styles.cartItem}>
                  <View style={styles.info}>
                    <Text style={styles.itemName}>{line.product.name}</Text>
                    <Text style={styles.itemSub}>
                      {t('eachPrice', { price: formatMoney(line.product.priceCents) })}
                    </Text>
                    <Text style={styles.itemPrice}>{formatMoney(line.lineCents)}</Text>
                    {line.quantity >= line.product.stockQuantity ? (
                      <Text style={[styles.limit, line.tooMany && styles.limitBroken]}>
                        {t('onlyLeft', { count: line.product.stockQuantity })}
                      </Text>
                    ) : null}
                  </View>
                  <QuantityStepper
                    product={line.product}
                    quantity={line.quantity}
                    onChange={(quantity) => setCartQuantity(line.product, quantity)}
                  />
                  <Pressable
                    onPress={() => setCartQuantity(line.product, 0)}
                    hitSlop={8}
                    style={styles.trashBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('remove')}: ${line.product.name}`}
                  >
                    <TrashIcon width={18} height={18} color={theme.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyCart}>
          <EmptyState icon="🛒" title={t('emptyCart')} hint={t('emptyCartHint')} />
        </View>
      )}

      {/* ── BOTTOM CHECKOUT BAR ── */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomTotal}>
          <Text style={styles.totalLabel}>{t('total')}</Text>
          <Text style={styles.totalValue}>{formatMoney(totalCents)}</Text>
        </View>
        <Pressable
          style={[styles.checkoutBtn, !canCheckout && styles.checkoutBtnDisabled]}
          onPress={() => {
            closeSearch();
            router.push('/checkout');
          }}
          disabled={!canCheckout}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canCheckout }}
        >
          <Text style={styles.checkoutBtnText}>{t('checkout')}</Text>
        </Pressable>
      </View>

      {scanning ? (
        <BarcodeScanner
          onClose={() => setScanning(false)}
          onScan={(barcode) => {
            setScanning(false);
            addByBarcode(barcode);
          }}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.background },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: theme.text },
  history: { marginLeft: 'auto' },
  cartBadge: {
    backgroundColor: theme.accent,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  cartBadgeText: { color: theme.onAccent, fontSize: 12, fontWeight: '700' },

  // Search
  searchRow: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.border,
  },
  // The whole bar shows the focus, so the field inside it needs no line of its own
  searchBarActive: { borderColor: theme.accent },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.text,
    outlineWidth: 0,
  },
  barcodeBtn: {
    width: 48,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: theme.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: { paddingHorizontal: 20, paddingBottom: 12 },

  // Lists
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 16 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  resultSoldOut: { opacity: 0.5 },
  info: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 2 },
  itemSub: { fontSize: 13, color: theme.textMuted, marginBottom: 2 },
  itemPrice: { fontSize: 15, fontWeight: '700', color: theme.text },
  limit: { fontSize: 13, fontWeight: '600', color: theme.warning, marginTop: 2 },
  limitBroken: { color: theme.danger },

  // Cart
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  categoryDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent },
  categoryName: { fontSize: 13, fontWeight: '700', color: theme.textSecondary },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  trashBtn: { padding: 4 },
  emptyCart: { flex: 1, justifyContent: 'center' },

  // Bottom bar
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  bottomTotal: { flexShrink: 1 },
  totalLabel: { fontSize: 13, color: theme.textMuted, fontWeight: '500', marginBottom: 2 },
  totalValue: { fontSize: 21, fontWeight: '800', color: theme.text },
  checkoutBtn: {
    backgroundColor: theme.accent,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 28,
    ...shadows.md,
  },
  checkoutBtnDisabled: { opacity: 0.4 },
  checkoutBtnText: { fontSize: 16, fontWeight: '700', color: theme.onAccent },
}));
