import { BarcodeIcon, CloseIcon, SearchIcon, TrashIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { useSales } from '@/hooks/useSales';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type PaymentMethod = 'cash' | 'stk' | null;

export default function SalesScreen() {
  const { language, cart, addToCart, removeFromCart, clearCart, updateCartQuantity } = useAppContext();
  const { products } = useInventory();
  const { createSale } = useSales();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [orderComplete, setOrderComplete] = useState(false);
  const [lastSaleItems, setLastSaleItems] = useState(cart);

  // ── Search ──
  const filteredProducts = searchQuery.trim().length > 0
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleAddFromSearch = (product: (typeof products)[0]) => {
    addToCart({ id: product.id, name: product.name, price: product.price, quantity: 1 });
    setSearchQuery('');
    setShowSearchResults(false);
  };

  const handleBarcodeScan = () => {
    if (products.length === 0) return;
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    addToCart({ id: randomProduct.id, name: randomProduct.name, price: randomProduct.price, quantity: 1 });
  };

  // ── Totals ──
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Receipt totals (use lastSaleItems after checkout)
  const receiptItems = orderComplete ? lastSaleItems : cart;
  const receiptSubtotal = receiptItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const receiptTax = receiptSubtotal * 0.1;
  const receiptTotal = receiptSubtotal + receiptTax;

  const getProductCategory = (productId: string) =>
    products.find((p) => p.id === productId)?.category || '';

  const thumbColors = (name: string) => {
    const bgs = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#FFE4E6'];
    const texts = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6', '#9F1239'];
    const i = (name.charCodeAt(0) + name.length) % bgs.length;
    return { bg: bgs[i], text: texts[i] };
  };

  // ── Checkout ──
  const handleCheckout = () => {
    if (cart.length === 0) return;
    setLastSaleItems([...cart]);
    setPaymentMethod(null);
    setOrderComplete(false);
    setShowPayment(true);
  };

  const handleConfirmPayment = async () => {
    if (paymentMethod !== 'cash') return;
    await createSale(cart);
    setOrderComplete(true);
  };

  const handleClosePayment = () => {
    if (orderComplete) clearCart();
    setShowPayment(false);
    setPaymentMethod(null);
    setOrderComplete(false);
  };

  // ── Group cart by category ──
  const groupedCartItems = cart.reduce<Record<string, typeof cart>>((groups, item) => {
    const category = getProductCategory(item.id);
    if (!groups[category]) groups[category] = [];
    groups[category].push(item);
    return groups;
  }, {});
  const categoryKeys = Object.keys(groupedCartItems);

  return (
    <View style={styles.container}>
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{getTranslation('pointOfSale', language)}</Text>
        {cartItemCount > 0 && (
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
          </View>
        )}
      </View>

      {/* ── SEARCH BAR + BARCODE ── */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <SearchIcon width={18} height={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setShowSearchResults(text.trim().length > 0);
            }}
            onFocus={() => {
              if (searchQuery.trim().length > 0) setShowSearchResults(true);
            }}
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => { setSearchQuery(''); setShowSearchResults(false); }}
              hitSlop={8}
            >
              <CloseIcon width={16} height={16} color="#9CA3AF" />
            </Pressable>
          )}
        </View>
        <Pressable style={styles.barcodeBtn} onPress={handleBarcodeScan}>
          <BarcodeIcon width={20} height={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* ── SEARCH RESULTS DROPDOWN ── */}
      {showSearchResults && filteredProducts.length > 0 && (
        <View style={styles.searchResults}>
          {filteredProducts.slice(0, 6).map((product) => {
            const { bg, text } = thumbColors(product.name);
            return (
              <Pressable
                key={product.id}
                style={styles.searchResultItem}
                onPress={() => handleAddFromSearch(product)}
              >
                <View style={[styles.searchResultThumb, { backgroundColor: bg }]}>
                  <Text style={[styles.searchResultThumbText, { color: text }]}>
                    {product.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.searchResultInfo}>
                  <Text style={styles.searchResultName}>{product.name}</Text>
                  <Text style={styles.searchResultCategory}>{product.category}</Text>
                </View>
                <Text style={styles.searchResultPrice}>${product.price.toFixed(2)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {showSearchResults && searchQuery.trim().length > 0 && filteredProducts.length === 0 && (
        <View style={styles.searchResults}>
          <View style={styles.searchResultItem}>
            <Text style={styles.noResultsText}>No products found</Text>
          </View>
        </View>
      )}

      {/* ── CART ITEMS ── */}
      {cart.length > 0 ? (
        <FlatList
          data={categoryKeys}
          keyExtractor={(cat) => cat}
          style={styles.cartList}
          contentContainerStyle={styles.cartListContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: category }) => (
            <View style={styles.categoryGroup}>
              <View style={styles.categoryHeader}>
                <View style={styles.categoryDot} />
                <Text style={styles.categoryName}>{category}</Text>
              </View>

              {groupedCartItems[category].map((item) => {
                const { bg, text } = thumbColors(item.name);
                return (
                  <View key={item.id} style={styles.cartItem}>
                    <View style={[styles.itemThumb, { backgroundColor: bg }]}>
                      <Text style={[styles.itemThumbText, { color: text }]}>
                        {item.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemCategory}>{getProductCategory(item.id)}</Text>
                      <Text style={styles.itemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                    <View style={styles.qtyControls}>
                      <Pressable
                        style={styles.qtyBtn}
                        onPress={() => updateCartQuantity(item.id, item.quantity - 1)}
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </Pressable>
                      <Text style={styles.qtyValue}>{item.quantity}</Text>
                      <Pressable
                        style={[styles.qtyBtn, styles.qtyBtnAccent]}
                        onPress={() => updateCartQuantity(item.id, item.quantity + 1)}
                      >
                        <Text style={[styles.qtyBtnText, styles.qtyBtnAccentText]}>+</Text>
                      </Pressable>
                    </View>
                    <Pressable onPress={() => removeFromCart(item.id)} hitSlop={8} style={styles.trashBtn}>
                      <TrashIcon width={18} height={18} color="#EF4444" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>{getTranslation('emptyCart', language)}</Text>
          <Text style={styles.emptySubtitle}>Search or scan items to add them</Text>
        </View>
      )}

      {/* ── BOTTOM CHECKOUT BAR ── */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomBarLeft}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
        </View>
        <Pressable
          style={[styles.checkoutBtn, cart.length === 0 && styles.checkoutBtnDisabled]}
          onPress={handleCheckout}
          disabled={cart.length === 0}
        >
          <Text style={styles.checkoutBtnText}>{getTranslation('checkout', language)}</Text>
          {cartItemCount > 0 && (
            <View style={styles.checkoutBadge}>
              <Text style={styles.checkoutBadgeText}>{cartItemCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* ── PAYMENT MODAL ── */}
      <Modal visible={showPayment} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClosePayment}>
        <View style={styles.paymentScreen}>
          {/* Modal Header */}
          <View style={styles.paymentHeader}>
            <Pressable onPress={handleClosePayment} style={styles.backBtn}>
              <Text style={styles.backArrow}>←</Text>
            </Pressable>
            <Text style={styles.paymentTitle}>Payment</Text>
            <View style={styles.backBtn} />
          </View>

          <ScrollView contentContainerStyle={styles.paymentContent} showsVerticalScrollIndicator={false}>
            {/* Amount Due Card */}
            <View style={styles.amountCard}>
              <View style={styles.cardCircle1} />
              <View style={styles.cardCircle2} />
              <Text style={styles.amountCardLabel}>Total Amount Due</Text>
              <Text style={styles.amountCardValue}>${receiptTotal.toFixed(2)}</Text>
            </View>

            {/* Order Summary */}
            <View style={styles.orderSummary}>
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Subtotal</Text>
                <Text style={styles.orderValue}>${receiptSubtotal.toFixed(2)}</Text>
              </View>
              <View style={styles.orderDivider} />
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Tax (10%)</Text>
                <Text style={styles.orderValue}>${receiptTax.toFixed(2)}</Text>
              </View>
              <View style={styles.orderDivider} />
              <View style={styles.orderRow}>
                <Text style={[styles.orderLabel, { fontWeight: '700', color: '#111827' }]}>Total</Text>
                <Text style={[styles.orderValue, { fontWeight: '800', fontSize: 16 }]}>${receiptTotal.toFixed(2)}</Text>
              </View>
            </View>

            {/* Items */}
            <Text style={styles.itemsTitle}>Items ({receiptItems.length})</Text>
            {receiptItems.map((item) => {
              const { bg, text } = thumbColors(item.name);
              return (
                <View key={item.id} style={styles.receiptItem}>
                  <View style={[styles.receiptThumb, { backgroundColor: bg }]}>
                    <Text style={[styles.receiptThumbText, { color: text }]}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptItemName}>{item.name}</Text>
                    <Text style={styles.receiptItemQty}>×{item.quantity}</Text>
                  </View>
                  <Text style={styles.receiptItemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
                </View>
              );
            })}

            {/* Payment Methods */}
            <Text style={styles.paymentMethodTitle}>Payment Method</Text>
            <View style={styles.paymentMethods}>
              {/* Cash */}
              <Pressable
                style={[styles.paymentMethodBtn, paymentMethod === 'cash' && styles.paymentMethodActive]}
                onPress={() => setPaymentMethod('cash')}
              >
                <Text style={styles.paymentMethodEmoji}>💵</Text>
                <Text style={[styles.paymentMethodName, paymentMethod === 'cash' && styles.paymentMethodNameActive]}>Cash</Text>
                {paymentMethod === 'cash' && (
                  <View style={styles.checkMark}>
                    <Text style={styles.checkMarkText}>✓</Text>
                  </View>
                )}
              </Pressable>

              {/* STK Push */}
              <Pressable
                style={[styles.paymentMethodBtn, styles.paymentMethodDisabled]}
                onPress={() => {}}
                disabled
              >
                <Text style={styles.paymentMethodEmoji}>📱</Text>
                <Text style={styles.paymentMethodName}>STK Push</Text>
                <View style={styles.comingSoonBadge}>
                  <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>
              </Pressable>
            </View>

            {/* Confirm / Success */}
            {orderComplete ? (
              <View style={styles.successBanner}>
                <Text style={styles.successEmoji}>✅</Text>
                <Text style={styles.successText}>Payment complete!</Text>
                <Text style={styles.successSub}>Thank you for your purchase</Text>
                <Pressable style={styles.doneBtn} onPress={handleClosePayment}>
                  <Text style={styles.doneBtnText}>Done</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={[styles.confirmBtn, !paymentMethod && styles.confirmBtnDisabled]}
                onPress={handleConfirmPayment}
                disabled={!paymentMethod}
              >
                <Text style={styles.confirmBtnText}>Confirm Payment</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const ACCENT = colors.accent;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 16 : 14,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  cartBadge: {
    backgroundColor: ACCENT, borderRadius: 12,
    minWidth: 24, height: 24, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 6,
  },
  cartBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // Search
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 12, gap: 10,
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F9FAFB', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 11,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  searchInput: {
    flex: 1, fontSize: 15, color: '#111827',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as any : {}),
  },
  barcodeBtn: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
  },

  // Search Results
  searchResults: {
    position: 'absolute', top: 110, left: 20, right: 20,
    backgroundColor: '#FFFFFF', borderRadius: 16,
    zIndex: 100, elevation: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 16,
    maxHeight: 320, overflow: 'hidden',
  },
  searchResultItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  searchResultThumb: {
    width: 40, height: 40, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  searchResultThumbText: { fontSize: 16, fontWeight: '700' },
  searchResultInfo: { flex: 1 },
  searchResultName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  searchResultCategory: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  searchResultPrice: { fontSize: 14, fontWeight: '700', color: '#111827' },
  noResultsText: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', flex: 1 },

  // Cart
  cartList: { flex: 1 },
  cartListContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 },

  categoryGroup: { marginBottom: 4 },
  categoryHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  categoryDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ACCENT },
  categoryName: { fontSize: 13, fontWeight: '700', color: '#374151' },

  cartItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  itemThumb: {
    width: 50, height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  itemThumbText: { fontSize: 18, fontWeight: '700' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 2 },
  itemCategory: { fontSize: 12, color: '#9CA3AF', marginBottom: 4 },
  itemPrice: { fontSize: 15, fontWeight: '700', color: '#111827' },

  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 1.5, borderColor: '#D1D5DB',
    justifyContent: 'center', alignItems: 'center',
  },
  qtyBtnAccent: { backgroundColor: ACCENT, borderColor: ACCENT },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#374151', lineHeight: 18 },
  qtyBtnAccentText: { color: '#FFFFFF' },
  qtyValue: { fontSize: 15, fontWeight: '700', color: '#111827', minWidth: 20, textAlign: 'center' },
  trashBtn: { padding: 4 },

  // Empty
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 48 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#9CA3AF', textAlign: 'center' },

  // Bottom Bar
  bottomBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16,
    borderTopWidth: 1, borderTopColor: '#F3F4F6', backgroundColor: '#FFFFFF',
  },
  bottomBarLeft: {},
  totalLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: '500', marginBottom: 2 },
  totalValue: { fontSize: 22, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
  checkoutBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: ACCENT, paddingVertical: 14, paddingHorizontal: 28,
    borderRadius: 28,
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  checkoutBtnDisabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0, elevation: 0 },
  checkoutBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  checkoutBadge: {
    backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 12,
    minWidth: 24, height: 24, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
  },
  checkoutBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // ── PAYMENT MODAL ──
  paymentScreen: { flex: 1, backgroundColor: '#FFFFFF' },
  paymentHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  backArrow: { fontSize: 22, color: '#111827', fontWeight: '300' },
  paymentTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  paymentContent: { padding: 20, paddingBottom: 48 },

  // Amount card
  amountCard: {
    borderRadius: 20, padding: 24, marginBottom: 24,
    backgroundColor: '#EEF7D0', overflow: 'hidden', position: 'relative',
  },
  cardCircle1: {
    position: 'absolute', right: -30, top: -30,
    width: 130, height: 130, borderRadius: 65, backgroundColor: `${ACCENT}25`,
  },
  cardCircle2: {
    position: 'absolute', right: 40, top: 20,
    width: 80, height: 80, borderRadius: 40, backgroundColor: `${ACCENT}18`,
  },
  amountCardLabel: { fontSize: 14, color: '#374151', fontWeight: '500', marginBottom: 8 },
  amountCardValue: { fontSize: 40, fontWeight: '800', color: '#111827', letterSpacing: -1 },

  // Order summary
  orderSummary: {
    backgroundColor: '#FAFAFA', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#F3F4F6', marginBottom: 24,
  },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  orderDivider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 4 },
  orderLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  orderValue: { fontSize: 14, color: '#111827', fontWeight: '600' },

  // Receipt items
  itemsTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  receiptItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  receiptThumb: {
    width: 36, height: 36, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center',
  },
  receiptThumbText: { fontSize: 14, fontWeight: '700' },
  receiptItemName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  receiptItemQty: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  receiptItemPrice: { fontSize: 14, fontWeight: '700', color: '#111827' },

  // Payment methods
  paymentMethodTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 24, marginBottom: 12 },
  paymentMethods: { gap: 12, marginBottom: 24 },
  paymentMethodBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 18, borderRadius: 16,
    borderWidth: 1.5, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF',
  },
  paymentMethodActive: { borderColor: ACCENT, backgroundColor: '#F0FDF4' },
  paymentMethodDisabled: { opacity: 0.6 },
  paymentMethodEmoji: { fontSize: 24 },
  paymentMethodName: { fontSize: 16, fontWeight: '600', color: '#374151', flex: 1 },
  paymentMethodNameActive: { color: ACCENT },
  checkMark: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
  },
  checkMarkText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  comingSoonBadge: {
    backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
  },
  comingSoonText: { fontSize: 11, fontWeight: '700', color: '#92400E' },

  // Confirm
  confirmBtn: {
    paddingVertical: 17, borderRadius: 16,
    alignItems: 'center', backgroundColor: '#111827',
  },
  confirmBtnDisabled: { backgroundColor: '#D1D5DB' },
  confirmBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Success
  successBanner: {
    backgroundColor: '#D1FAE5', borderRadius: 20,
    padding: 28, alignItems: 'center', gap: 8,
  },
  successEmoji: { fontSize: 40 },
  successText: { fontSize: 18, fontWeight: '700', color: '#065F46' },
  successSub: { fontSize: 14, color: '#065F46', marginBottom: 12 },
  doneBtn: {
    backgroundColor: ACCENT, paddingVertical: 14, paddingHorizontal: 48,
    borderRadius: 28, marginTop: 8,
  },
  doneBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
