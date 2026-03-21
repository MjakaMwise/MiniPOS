import { BarcodeIcon, SearchIcon, TrashIcon } from '@/components/icons';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { useSales } from '@/hooks/useSales';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
} from 'react-native';

type ViewMode = 'products' | 'ticket';
type PaymentMethod = 'cash' | 'card' | null;

export default function SalesScreen() {
  const { language, cart, addToCart, removeFromCart, clearCart, updateCartQuantity } = useAppContext();
  const { products } = useInventory();
  const { createSale } = useSales();

  const [viewMode, setViewMode] = useState<ViewMode>('products');
  const [showCharge, setShowCharge] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [amountReceived, setAmountReceived] = useState('');
  const [lastSaleItems, setLastSaleItems] = useState(cart);
  const [orderComplete, setOrderComplete] = useState(false);

  const DISCOUNT_RATE = 0.10;

  const filteredProducts = products.filter((p) => {
    const matchesSearch = searchQuery.trim() === '' || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All Items' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleBarcodeScan = () => {
    if (products.length === 0) return;
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    addToCart({ id: randomProduct.id, name: randomProduct.name, price: randomProduct.price, quantity: 1 });
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal * DISCOUNT_RATE;
  const total = subtotal - discount;
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const receiptItems = orderComplete ? lastSaleItems : cart;
  const receiptSubtotal = receiptItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const receiptDiscount = receiptSubtotal * DISCOUNT_RATE;
  const receiptTotal = receiptSubtotal - receiptDiscount;

  const handleCharge = () => {
    if (cart.length === 0) return;
    setLastSaleItems([...cart]);
    setAmountReceived(total.toFixed(2));
    setShowCharge(true);
    setOrderComplete(false);
  };

  const handleConfirmPayment = async () => {
    if (!paymentMethod) return;
    await createSale(cart);
    setOrderComplete(true);
  };

  const handleCloseCharge = () => {
    if (orderComplete) clearCart();
    setShowCharge(false);
    setPaymentMethod(null);
    setOrderComplete(false);
    if (orderComplete) setViewMode('products');
  };

  const getProductCategory = (productId: string) =>
    products.find((p) => p.id === productId)?.category || '';

  const thumbColors = (name: string) => {
    const palette = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#FFE4E6'];
    const textPalette = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6', '#9F1239'];
    const idx = (name.charCodeAt(0) + name.length) % palette.length;
    return { bg: palette[idx], text: textPalette[idx] };
  };

  const orderId = `#${Date.now().toString(36).toUpperCase()}`;
  const orderDate = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const orderTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  // Product Grid Card
  const renderProductCard = ({ item }: { item: (typeof products)[0] }) => {
    const cartItem = cart.find((c) => c.id === item.id);
    const qty = cartItem?.quantity || 0;
    const { bg, text } = thumbColors(item.name);
    return (
      <View style={styles.productCard}>
        <View style={[styles.productThumb, { backgroundColor: bg }]}>
          <Text style={[styles.productThumbText, { color: text }]}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.productCardName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.productCardPrice}>${item.price.toFixed(2)}</Text>
        <View style={styles.qtyRow}>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => qty > 0 && updateCartQuantity(item.id, qty - 1)}
          >
            <Text style={styles.qtyBtnText}>−</Text>
          </Pressable>
          <Text style={styles.qtyNum}>{qty}</Text>
          <Pressable
            style={[styles.qtyBtn, styles.qtyBtnGreen]}
            onPress={() =>
              qty === 0
                ? addToCart({ id: item.id, name: item.name, price: item.price, quantity: 1 })
                : updateCartQuantity(item.id, qty + 1)
            }
          >
            <Text style={[styles.qtyBtnText, styles.qtyBtnGreenText]}>+</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  // Ticket Cart Item
  const renderTicketItem = ({ item }: { item: typeof cart[0] }) => {
    const { bg, text } = thumbColors(item.name);
    const category = getProductCategory(item.id);
    return (
      <View style={styles.ticketItem}>
        <View style={[styles.ticketThumb, { backgroundColor: bg }]}>
          <Text style={[styles.ticketThumbText, { color: text }]}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.ticketInfo}>
          <View style={styles.ticketTopRow}>
            <Text style={styles.ticketName}>{item.name}</Text>
            <Pressable onPress={() => removeFromCart(item.id)} hitSlop={8}>
              <TrashIcon width={18} height={18} color="#EF4444" />
            </Pressable>
          </View>
          <Text style={styles.ticketCategory} numberOfLines={1}>{category}</Text>
          <View style={styles.ticketBottomRow}>
            <Text style={styles.ticketPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
            <View style={styles.ticketQtyRow}>
              <Pressable style={styles.qtyBtn} onPress={() => updateCartQuantity(item.id, item.quantity - 1)}>
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <Text style={styles.ticketQtyNum}>{item.quantity}</Text>
              <Pressable style={[styles.qtyBtn, styles.qtyBtnGreen]} onPress={() => updateCartQuantity(item.id, item.quantity + 1)}>
                <Text style={[styles.qtyBtnText, styles.qtyBtnGreenText]}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>

      {/* ── HEADER ── */}
      <View style={styles.header}>
        {/* Grid icon */}
        <View style={styles.gridIconWrap}>
          {[0,1,2,3].map(i => <View key={i} style={styles.gridDot} />)}
        </View>

        {/* Ticket toggle badge */}
        <Pressable
          style={[styles.ticketBadge, viewMode === 'ticket' && styles.ticketBadgeActive]}
          onPress={() => setViewMode(viewMode === 'products' ? 'ticket' : 'products')}
        >
          <Text style={[styles.ticketBadgeText, viewMode === 'ticket' && styles.ticketBadgeTextActive]}>
            Ticket
          </Text>
          {cartItemCount > 0 && (
            <View style={[styles.ticketCountBubble, viewMode === 'ticket' && styles.ticketCountBubbleActive]}>
              <Text style={[styles.ticketCountText, viewMode === 'ticket' && styles.ticketCountTextActive]}>
                {cartItemCount}
              </Text>
            </View>
          )}
        </Pressable>

        {/* Bell icon */}
        <Pressable style={styles.headerBtn}>
          <Text style={styles.headerBtnIcon}>🔔</Text>
        </Pressable>
      </View>

      {/* ── SEARCH (products mode) ── */}
      {viewMode === 'products' && (
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <SearchIcon width={18} height={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search.."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <Pressable style={styles.iconCircleBtn}>
            <Text style={styles.iconCircleBtnText}>⚙</Text>
          </Pressable>
          <Pressable style={styles.iconCircleBtn} onPress={handleBarcodeScan}>
            <BarcodeIcon width={20} height={20} color="#374151" />
          </Pressable>
        </View>
      )}

      {/* ── PRODUCTS VIEW ── */}
      {viewMode === 'products' && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>All Items</Text>
            <Pressable><Text style={styles.seeAll}>See All</Text></Pressable>
          </View>
          <View style={styles.filterChips}>
            <Pressable style={styles.addChip}>
              <Text style={styles.addChipText}>⊕  Add</Text>
            </Pressable>
            <Pressable
              style={[styles.filterChip, selectedCategory === 'All Items' && styles.filterChipActive]}
              onPress={() => setSelectedCategory('All Items')}
            >
              <Text style={[styles.filterChipText, selectedCategory === 'All Items' && styles.filterChipTextActive]}>All Items</Text>
            </Pressable>
            <Pressable style={styles.filterChip}>
              <Text style={styles.filterChipText}>Categories  ▾</Text>
            </Pressable>
          </View>
          <FlatList
            data={filteredProducts}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridContent}
            showsVerticalScrollIndicator={false}
            renderItem={renderProductCard}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🛍️</Text>
                <Text style={styles.emptyText}>No products found</Text>
              </View>
            }
          />
        </>
      )}

      {/* ── TICKET VIEW ── */}
      {viewMode === 'ticket' && (
        <>
          {cart.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={styles.emptyText}>Your ticket is empty</Text>
              <Pressable style={styles.browseBtn} onPress={() => setViewMode('products')}>
                <Text style={styles.browseBtnText}>Browse Products</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={cart}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.ticketListContent}
              showsVerticalScrollIndicator={false}
              renderItem={renderTicketItem}
              ListFooterComponent={
                <View style={styles.summaryBox}>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Sub total :</Text>
                    <Text style={styles.summaryValue}>${subtotal.toFixed(2)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Discount :</Text>
                    <Text style={[styles.summaryValue, { color: '#EF4444' }]}>-${discount.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.summaryDivider, { marginTop: 8 }]} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>total :</Text>
                    <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
                  </View>
                </View>
              }
            />
          )}
        </>
      )}

      {/* ── BOTTOM BAR ── */}
      <View style={styles.bottomBar}>
        <Pressable style={styles.saveBtn} onPress={clearCart}>
          <Text style={styles.saveBtnText}>Save</Text>
        </Pressable>
        <Pressable
          style={[styles.chargeBtn, cart.length === 0 && styles.chargeBtnDisabled]}
          onPress={handleCharge}
          disabled={cart.length === 0}
        >
          <Text style={styles.chargeBtnText}>Charge</Text>
        </Pressable>
      </View>

      {/* ── CHARGE MODAL ── */}
      <Modal visible={showCharge} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleCloseCharge}>
        <View style={styles.chargeScreen}>
          <View style={styles.chargeHeader}>
            <Pressable onPress={handleCloseCharge} style={styles.backBtn}>
              <Text style={styles.backArrow}>←</Text>
            </Pressable>
            <Text style={styles.chargeTitle}>Charge</Text>
            <Pressable style={styles.backBtn}>
              <Text style={styles.menuDots}>⋮</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.chargeContent} showsVerticalScrollIndicator={false}>
            {/* Green amount card */}
            <View style={styles.amountCard}>
              <View style={styles.cardCircle1} />
              <View style={styles.cardCircle2} />
              <Text style={styles.amountCardLabel}>Total Amount Due</Text>
              <Text style={styles.amountCardValue}>${receiptTotal.toFixed(2)}</Text>
            </View>

            {/* Order info */}
            <View style={styles.orderDetails}>
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>ID order :</Text>
                <Text style={styles.orderValue}>{orderId}</Text>
              </View>
              <View style={styles.orderDivider} />
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Date :</Text>
                <Text style={styles.orderValue}>{orderDate}</Text>
                <Text style={[styles.orderValue, { marginLeft: 'auto' }]}>{orderTime}</Text>
              </View>
            </View>

            {/* Amount received */}
            <View style={styles.receivedSection}>
              <Text style={styles.receivedLabel}>Amount Received</Text>
              <TextInput
                style={styles.receivedInput}
                value={amountReceived}
                onChangeText={setAmountReceived}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Payment method buttons */}
            <View style={styles.paymentSection}>
              <Pressable
                style={[styles.paymentBtn, styles.cashBtn, paymentMethod === 'cash' && styles.paymentBtnSelected]}
                onPress={() => setPaymentMethod('cash')}
              >
                <Text style={styles.cashBtnText}>💵  Cash</Text>
              </Pressable>
              <Pressable
                style={[styles.paymentBtn, styles.cardPayBtn, paymentMethod === 'card' && styles.paymentBtnSelected, paymentMethod === 'card' && { backgroundColor: colors.accent }]}
                onPress={() => setPaymentMethod('card')}
              >
                <Text style={[styles.cardPayBtnText, paymentMethod === 'card' && styles.cashBtnText]}>💳  Card</Text>
              </Pressable>
            </View>

            {/* Success / Confirm */}
            {orderComplete ? (
              <View style={styles.successBanner}>
                <Text style={styles.successText}>✓  Payment complete! Thank you.</Text>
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
    backgroundColor: '#FFFFFF',
  },
  gridIconWrap: {
    width: 36, height: 36,
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 4, padding: 4,
  },
  gridDot: { width: 11, height: 11, borderRadius: 2, backgroundColor: '#D1D5DB' },
  headerBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  headerBtnIcon: { fontSize: 18 },

  // Ticket badge
  ticketBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 18, paddingVertical: 9,
    borderRadius: 24, borderWidth: 1.5, borderColor: '#E5E7EB',
  },
  ticketBadgeActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  ticketBadgeText: { fontSize: 14, fontWeight: '700', color: '#374151' },
  ticketBadgeTextActive: { color: '#FFFFFF' },
  ticketCountBubble: {
    backgroundColor: '#E5E7EB', borderRadius: 11,
    minWidth: 22, height: 22, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4,
  },
  ticketCountBubbleActive: { backgroundColor: 'rgba(255,255,255,0.3)' },
  ticketCountText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  ticketCountTextActive: { color: '#FFFFFF' },

  // Search
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 14, gap: 8,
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
  iconCircleBtn: {
    width: 42, height: 42, borderRadius: 11,
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#F3F4F6',
    justifyContent: 'center', alignItems: 'center',
  },
  iconCircleBtnText: { fontSize: 18, color: '#374151' },

  // Section header
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  seeAll: { fontSize: 13, fontWeight: '600', color: ACCENT },

  // Filter chips
  filterChips: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 16,
  },
  addChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E5E7EB',
  },
  addChipText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E5E7EB',
  },
  filterChipActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  filterChipTextActive: { color: '#FFFFFF' },

  // Product grid
  gridRow: { paddingHorizontal: 20, gap: 12 },
  gridContent: { paddingBottom: 16 },
  productCard: {
    flex: 1, backgroundColor: '#FFFFFF',
    borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  productThumb: {
    width: '100%', aspectRatio: 1, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginBottom: 10,
  },
  productThumbText: { fontSize: 32, fontWeight: '700' },
  productCardName: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 4 },
  productCardPrice: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 26, height: 26, borderRadius: 13,
    borderWidth: 1.5, borderColor: '#D1D5DB',
    justifyContent: 'center', alignItems: 'center',
  },
  qtyBtnGreen: { backgroundColor: ACCENT, borderColor: ACCENT },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#374151', lineHeight: 18 },
  qtyBtnGreenText: { color: '#FFFFFF' },
  qtyNum: { fontSize: 14, fontWeight: '700', color: '#111827', minWidth: 16, textAlign: 'center' },

  // Ticket items
  ticketListContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  ticketItem: {
    flexDirection: 'row', paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6', gap: 14,
  },
  ticketThumb: {
    width: 72, height: 72, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  ticketThumbText: { fontSize: 26, fontWeight: '700' },
  ticketInfo: { flex: 1 },
  ticketTopRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 2,
  },
  ticketName: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1 },
  ticketCategory: { fontSize: 12, color: '#9CA3AF', marginBottom: 8 },
  ticketBottomRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  ticketPrice: { fontSize: 16, fontWeight: '700', color: '#111827' },
  ticketQtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketQtyNum: {
    fontSize: 14, fontWeight: '700', color: '#111827',
    minWidth: 20, textAlign: 'center',
  },

  // Summary
  summaryBox: { paddingTop: 8, paddingBottom: 8 },
  summaryDivider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  summaryLabel: { fontSize: 14, color: '#6B7280' },
  summaryValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  totalValue: { fontSize: 17, fontWeight: '800', color: '#111827' },

  // Empty
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 48 },
  emptyIcon: { fontSize: 52, marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#9CA3AF', fontWeight: '500', marginBottom: 20 },
  browseBtn: { paddingHorizontal: 24, paddingVertical: 12, backgroundColor: ACCENT, borderRadius: 24 },
  browseBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // Bottom bar
  bottomBar: {
    flexDirection: 'row', gap: 12,
    paddingHorizontal: 20, paddingVertical: 16,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  saveBtn: {
    flex: 1, paddingVertical: 16, borderRadius: 32,
    borderWidth: 1.5, borderColor: '#111827', alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#111827' },
  chargeBtn: {
    flex: 1, paddingVertical: 16, borderRadius: 32,
    backgroundColor: ACCENT, alignItems: 'center',
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 4,
  },
  chargeBtnDisabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0, elevation: 0 },
  chargeBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Charge modal
  chargeScreen: { flex: 1, backgroundColor: '#FFFFFF' },
  chargeHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  backArrow: { fontSize: 22, color: '#111827', fontWeight: '300' },
  chargeTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  menuDots: { fontSize: 22, color: '#374151', letterSpacing: 1 },
  chargeContent: { padding: 20, paddingBottom: 48 },

  amountCard: {
    borderRadius: 20, padding: 24, marginBottom: 24,
    backgroundColor: '#EEF7D0',
    overflow: 'hidden', position: 'relative',
  },
  cardCircle1: {
    position: 'absolute', right: -30, top: -30,
    width: 130, height: 130, borderRadius: 65,
    backgroundColor: `${ACCENT}25`,
  },
  cardCircle2: {
    position: 'absolute', right: 40, top: 20,
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: `${ACCENT}18`,
  },
  amountCardLabel: { fontSize: 14, color: '#374151', fontWeight: '500', marginBottom: 8 },
  amountCardValue: { fontSize: 40, fontWeight: '800', color: '#111827', letterSpacing: -1 },

  orderDetails: {
    backgroundColor: '#FAFAFA', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#F3F4F6', marginBottom: 24,
  },
  orderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  orderDivider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 4 },
  orderLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500', width: 80 },
  orderValue: { fontSize: 13, color: '#111827', fontWeight: '600' },

  receivedSection: { marginBottom: 24 },
  receivedLabel: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 10 },
  receivedInput: {
    backgroundColor: '#F9FAFB', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: '#111827', fontWeight: '500',
    borderWidth: 1, borderColor: '#F3F4F6',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as any : {}),
  },

  paymentSection: { gap: 12, marginBottom: 24 },
  paymentBtn: { paddingVertical: 17, borderRadius: 16, alignItems: 'center' },
  paymentBtnSelected: {
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  cashBtn: { backgroundColor: ACCENT },
  cashBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  cardPayBtn: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E5E7EB' },
  cardPayBtnText: { fontSize: 16, fontWeight: '700', color: '#374151' },

  confirmBtn: {
    paddingVertical: 17, borderRadius: 16,
    alignItems: 'center', backgroundColor: '#111827',
  },
  confirmBtnDisabled: { backgroundColor: '#D1D5DB' },
  confirmBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  successBanner: {
    backgroundColor: '#D1FAE5', borderRadius: 14,
    padding: 18, alignItems: 'center',
  },
  successText: { fontSize: 15, fontWeight: '700', color: '#065F46' },
});
