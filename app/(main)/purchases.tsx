import { CloseIcon, PlusIcon } from '@/components/icons';
import { Button, TextInput } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function PurchasesScreen() {
  const { language } = useAppContext();
  const { products } = useInventory();
  const { purchases, createPurchase } = usePurchases();
  const [showAddModal, setShowAddModal] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreatePurchase = async () => {
    if (!supplierName || !totalAmount) return;
    setSaving(true);
    try {
      await createPurchase({
        supplierName,
        totalAmount: parseFloat(totalAmount) || 0,
        notes: notes || undefined,
        items: selectedProductId && quantity
          ? [{ productId: selectedProductId, quantity: parseInt(quantity, 10) || 0 }]
          : [],
      });
      setSupplierName(''); setTotalAmount(''); setNotes('');
      setSelectedProductId(''); setQuantity('');
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  const thumbColors = (name: string) => {
    const bgs = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#FFE4E6'];
    const texts = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6', '#9F1239'];
    const i = (name.charCodeAt(0) + name.length) % bgs.length;
    return { bg: bgs[i], text: texts[i] };
  };

  const totalSpend = purchases.reduce((s, p) => s + p.totalAmount, 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{getTranslation('recentPurchases', language)}</Text>
          <Text style={styles.headerSubtitle}>{purchases.length} total purchases</Text>
        </View>
        <View style={styles.statPill}>
          <Text style={styles.statPillText}>💰 ${totalSpend.toFixed(0)}</Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: '#EEF7D0' }]}>
          <Text style={styles.summaryCardValue}>{purchases.length}</Text>
          <Text style={styles.summaryCardLabel}>Total Orders</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#DBEAFE' }]}>
          <Text style={styles.summaryCardValue}>${totalSpend.toFixed(0)}</Text>
          <Text style={styles.summaryCardLabel}>Total Spent</Text>
        </View>
      </View>

      {/* List */}
      <Text style={styles.listTitle}>All Purchases</Text>
      <FlatList
        data={purchases}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const { bg, text } = thumbColors(item.supplierName);
          return (
            <View style={styles.purchaseRow}>
              <View style={[styles.purchaseThumb, { backgroundColor: bg }]}>
                <Text style={[styles.purchaseThumbText, { color: text }]}>
                  {item.supplierName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.purchaseInfo}>
                <Text style={styles.purchaseSupplier}>{item.supplierName}</Text>
                <Text style={styles.purchaseDate}>{item.createdAt.toLocaleDateString()}</Text>
              </View>
              <View style={styles.purchaseRight}>
                <Text style={styles.purchaseAmount}>${item.totalAmount.toFixed(2)}</Text>
                <View style={styles.purchaseItemsBadge}>
                  <Text style={styles.purchaseItemsText}>{item.itemCount} items</Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyTitle}>No purchases yet</Text>
            <Text style={styles.emptySubtitle}>Record supplier purchases to keep inventory updated</Text>
          </View>
        }
      />

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setShowAddModal(true)}>
        <PlusIcon width={28} height={28} color="#FFFFFF" />
      </Pressable>

      {/* Add Modal */}
      <Modal visible={showAddModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Record Purchase</Text>
            <Pressable onPress={() => setShowAddModal(false)} style={styles.modalCloseBtn}>
              <CloseIcon width={22} height={22} />
            </Pressable>
          </View>
          <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            <TextInput label="Supplier Name" placeholder="e.g., Fresh Farms Co." value={supplierName} onChangeText={setSupplierName} containerStyle={styles.formInput} />
            <TextInput label="Total Amount" placeholder="0.00" value={totalAmount} onChangeText={setTotalAmount} keyboardType="decimal-pad" containerStyle={styles.formInput} />

            <Text style={styles.sectionLabel}>Stock to add (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {products.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.chip, selectedProductId === p.id && styles.chipActive]}
                  onPress={() => setSelectedProductId(selectedProductId === p.id ? '' : p.id)}
                >
                  <Text style={[styles.chipText, selectedProductId === p.id && styles.chipTextActive]}>{p.name}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {selectedProductId ? (
              <TextInput label="Quantity to add" placeholder="0" value={quantity} onChangeText={setQuantity} keyboardType="numeric" containerStyle={styles.formInput} />
            ) : null}

            <TextInput label="Notes (optional)" placeholder="Any notes..." value={notes} onChangeText={setNotes} containerStyle={styles.formInput} />

            <View style={styles.formBtns}>
              <Button title={getTranslation('cancel', language)} variant="secondary" size="medium" onPress={() => setShowAddModal(false)} style={styles.formBtn} />
              <Button title={saving ? 'Saving...' : getTranslation('save', language)} variant="primary" size="medium" onPress={handleCreatePurchase} style={styles.formBtn} />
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

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 16 : 14,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 2 },
  headerSubtitle: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },
  statPill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#F3F4F6',
  },
  statPillText: { fontSize: 13, fontWeight: '600', color: '#374151' },

  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 16 },
  summaryCardValue: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 4 },
  summaryCardLabel: { fontSize: 12, fontWeight: '500', color: '#6B7280' },

  listTitle: { fontSize: 16, fontWeight: '700', color: '#111827', paddingHorizontal: 20, marginBottom: 10 },
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },

  purchaseRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  purchaseThumb: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  purchaseThumbText: { fontSize: 16, fontWeight: '700' },
  purchaseInfo: { flex: 1 },
  purchaseSupplier: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 3 },
  purchaseDate: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  purchaseRight: { alignItems: 'flex-end', gap: 6 },
  purchaseAmount: { fontSize: 15, fontWeight: '700', color: '#111827' },
  purchaseItemsBadge: { backgroundColor: '#EEF7D0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  purchaseItemsText: { fontSize: 11, fontWeight: '700', color: '#3D7C00' },

  emptyState: { paddingTop: 60, alignItems: 'center', gap: 8 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  emptySubtitle: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 32 },

  fab: {
    position: 'absolute', bottom: 28, right: 24,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: ACCENT, justifyContent: 'center', alignItems: 'center',
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },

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
  sectionLabel: { fontSize: 14, fontWeight: '600', color: '#6B7280', marginBottom: 8, marginTop: 8 },
  chipScroll: { marginBottom: 16 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E5E7EB', marginRight: 8,
  },
  chipActive: { borderColor: ACCENT, backgroundColor: '#F0FDF4' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  chipTextActive: { color: ACCENT },
  formBtns: { flexDirection: 'row', gap: 12, marginTop: 24 },
  formBtn: { flex: 1 },
});
