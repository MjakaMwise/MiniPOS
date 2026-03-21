import { CloseIcon, PlusIcon } from '@/components/icons';
import { Button, TextInput } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface NewProduct {
  name: string;
  price: string;
  stock: string;
  category: string;
}

export default function InventoryScreen() {
  const { language } = useAppContext();
  const { products, loading, addProduct } = useInventory();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState<NewProduct>({
    name: '', price: '', stock: '', category: '',
  });

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.stock || !newProduct.category) return;
    await addProduct({
      name: newProduct.name,
      price: parseFloat(newProduct.price) || 0,
      stockQuantity: parseInt(newProduct.stock, 10) || 0,
      category: newProduct.category,
    });
    setNewProduct({ name: '', price: '', stock: '', category: '' });
    setShowAddModal(false);
  };

  const thumbColors = (name: string) => {
    const bgs = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#FFE4E6'];
    const texts = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6', '#9F1239'];
    const i = (name.charCodeAt(0) + name.length) % bgs.length;
    return { bg: bgs[i], text: texts[i] };
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const totalValue = products.reduce((sum, p) => sum + p.price * p.stockQuantity, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity < 10).length;

  return (
    <View style={styles.container}>
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{getTranslation('products', language)}</Text>
          <Text style={styles.headerSubtitle}>{products.length} items in stock</Text>
        </View>
        <View style={styles.headerStats}>
          <View style={styles.statPill}>
            <Text style={styles.statPillText}>📦 {products.length}</Text>
          </View>
        </View>
      </View>

      {/* ── SUMMARY CARDS ── */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: '#EEF7D0' }]}>
          <Text style={styles.summaryCardValue}>${totalValue.toFixed(0)}</Text>
          <Text style={styles.summaryCardLabel}>Total Value</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: lowStockCount > 0 ? '#FEF3C7' : '#D1FAE5' }]}>
          <Text style={styles.summaryCardValue}>{lowStockCount}</Text>
          <Text style={styles.summaryCardLabel}>Low Stock</Text>
        </View>
      </View>

      {/* ── PRODUCT LIST ── */}
      <Text style={styles.listHeader}>All Products</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const { bg, text } = thumbColors(item.name);
          const isLow = item.stockQuantity < 10;
          return (
            <View style={styles.productRow}>
              {/* Thumb */}
              <View style={[styles.productThumb, { backgroundColor: bg }]}>
                <Text style={[styles.productThumbText, { color: text }]}>
                  {item.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              {/* Info */}
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productCategory}>{item.category}</Text>
              </View>
              {/* Right side */}
              <View style={styles.productRight}>
                <Text style={styles.productPrice}>${item.price.toFixed(2)}</Text>
                <View style={[styles.stockBadge, isLow ? styles.stockBadgeLow : styles.stockBadgeOk]}>
                  <Text style={[styles.stockBadgeText, isLow ? styles.stockBadgeLowText : styles.stockBadgeOkText]}>
                    {item.stockQuantity} {isLow ? '⚠' : ''}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No products yet</Text>
            <Text style={styles.emptySubtext}>Tap the + button to add your first product</Text>
          </View>
        }
      />

      {/* ── FAB ── */}
      <Pressable style={styles.fab} onPress={() => setShowAddModal(true)}>
        <PlusIcon width={28} height={28} color="#FFFFFF" />
      </Pressable>

      {/* ── ADD PRODUCT MODAL ── */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{getTranslation('addProduct', language)}</Text>
            <Pressable onPress={() => setShowAddModal(false)} style={styles.modalCloseBtn}>
              <CloseIcon width={22} height={22} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalContent}
            showsVerticalScrollIndicator={false}
          >
            <TextInput
              label={getTranslation('productName', language)}
              placeholder="e.g., Milk, Bread"
              value={newProduct.name}
              onChangeText={(t) => setNewProduct({ ...newProduct, name: t })}
              containerStyle={styles.formInput}
            />
            <TextInput
              label={getTranslation('category', language)}
              placeholder="e.g., Dairy, Bakery"
              value={newProduct.category}
              onChangeText={(t) => setNewProduct({ ...newProduct, category: t })}
              containerStyle={styles.formInput}
            />
            <TextInput
              label={getTranslation('price', language)}
              placeholder="0.00"
              value={newProduct.price}
              onChangeText={(t) => setNewProduct({ ...newProduct, price: t })}
              keyboardType="decimal-pad"
              containerStyle={styles.formInput}
            />
            <TextInput
              label={getTranslation('stock', language)}
              placeholder="0"
              value={newProduct.stock}
              onChangeText={(t) => setNewProduct({ ...newProduct, stock: t })}
              keyboardType="numeric"
              containerStyle={styles.formInput}
            />
            <View style={styles.formBtns}>
              <Button
                title={getTranslation('cancel', language)}
                variant="secondary"
                size="medium"
                onPress={() => setShowAddModal(false)}
                style={styles.formBtn}
              />
              <Button
                title={getTranslation('save', language)}
                variant="primary"
                size="medium"
                onPress={handleAddProduct}
                style={styles.formBtn}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const ACCENT = colors.accent;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  centered: { justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 16 : 14,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 2 },
  headerSubtitle: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },
  headerStats: { flexDirection: 'row', gap: 8 },
  statPill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#F3F4F6',
  },
  statPillText: { fontSize: 13, fontWeight: '600', color: '#374151' },

  // Summary cards
  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  summaryCard: {
    flex: 1, borderRadius: 16, padding: 16,
  },
  summaryCardValue: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 4 },
  summaryCardLabel: { fontSize: 12, fontWeight: '500', color: '#6B7280' },

  // List
  listHeader: {
    fontSize: 16, fontWeight: '700', color: '#111827',
    paddingHorizontal: 20, marginBottom: 10,
  },
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  productRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, gap: 14,
    borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  productThumb: {
    width: 50, height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  productThumbText: { fontSize: 18, fontWeight: '700' },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 3 },
  productCategory: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  productRight: { alignItems: 'flex-end', gap: 6 },
  productPrice: { fontSize: 15, fontWeight: '700', color: '#111827' },
  stockBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  stockBadgeOk: { backgroundColor: '#D1FAE5' },
  stockBadgeLow: { backgroundColor: '#FEF3C7' },
  stockBadgeText: { fontSize: 11, fontWeight: '700' },
  stockBadgeOkText: { color: '#065F46' },
  stockBadgeLowText: { color: '#92400E' },

  // Empty
  emptyState: { paddingTop: 60, alignItems: 'center', gap: 8 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#374151' },
  emptySubtext: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 32 },

  // FAB
  fab: {
    position: 'absolute', bottom: 28, right: 24,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },

  // Modal
  modalContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 18,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  modalCloseBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  modalScroll: { flex: 1 },
  modalContent: { padding: 20, paddingBottom: 48 },
  formInput: { marginBottom: 16 },
  formBtns: { flexDirection: 'row', gap: 12, marginTop: 24 },
  formBtn: { flex: 1 },
});
