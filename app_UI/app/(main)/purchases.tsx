import { CloseIcon, PlusIcon } from '@/components/icons';
import { Button, Card, TextInput } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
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
      setSupplierName('');
      setTotalAmount('');
      setNotes('');
      setSelectedProductId('');
      setQuantity('');
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{getTranslation('recentPurchases', language)}</Text>
          <Text style={styles.subtitle}>{purchases.length} total purchases</Text>
        </View>
      </View>

      {/* Purchases List */}
      <FlatList
        data={purchases}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        renderItem={({ item }) => (
          <Card style={styles.purchaseCard}>
            <View style={styles.purchaseHeader}>
              <Text style={styles.supplierName}>{item.supplierName}</Text>
              <Text style={styles.purchaseAmount}>${item.totalAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.purchaseFooter}>
              <Text style={styles.purchaseDate}>
                {item.createdAt.toLocaleDateString()}
              </Text>
              <Text style={styles.purchaseItems}>{item.itemCount} items</Text>
            </View>
            {item.notes ? (
              <Text style={styles.purchaseNotes}>{item.notes}</Text>
            ) : null}
          </Card>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyTitle}>No purchases yet</Text>
            <Text style={styles.emptySubtitle}>
              Record supplier purchases to keep your inventory updated
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setShowAddModal(true)}>
        <PlusIcon width={32} height={32} color={colors.white} />
      </Pressable>

      {/* Add Purchase Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Record Purchase</Text>
            <Pressable onPress={() => setShowAddModal(false)}>
              <CloseIcon width={24} height={24} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={styles.formContainer}
            showsVerticalScrollIndicator={false}
          >
            <TextInput
              label="Supplier Name"
              placeholder="e.g., Fresh Farms Co."
              value={supplierName}
              onChangeText={setSupplierName}
              containerStyle={styles.formInput}
            />

            <TextInput
              label="Total Amount"
              placeholder="0.00"
              value={totalAmount}
              onChangeText={setTotalAmount}
              keyboardType="decimal-pad"
              containerStyle={styles.formInput}
            />

            <Text style={styles.sectionLabel}>Stock to add (optional)</Text>

            {/* Product Selector */}
            <View style={styles.productSelector}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {products.map((p) => (
                  <Pressable
                    key={p.id}
                    style={[
                      styles.productChip,
                      selectedProductId === p.id && styles.productChipActive,
                    ]}
                    onPress={() => setSelectedProductId(selectedProductId === p.id ? '' : p.id)}
                  >
                    <Text
                      style={[
                        styles.productChipText,
                        selectedProductId === p.id && styles.productChipTextActive,
                      ]}
                    >
                      {p.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {selectedProductId ? (
              <TextInput
                label="Quantity to add"
                placeholder="0"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                containerStyle={styles.formInput}
              />
            ) : null}

            <TextInput
              label="Notes (optional)"
              placeholder="Any notes..."
              value={notes}
              onChangeText={setNotes}
              containerStyle={styles.formInput}
            />

            <View style={styles.formButtons}>
              <Button
                title={getTranslation('cancel', language)}
                variant="secondary"
                size="medium"
                onPress={() => setShowAddModal(false)}
                style={styles.formButton}
              />
              <Button
                title={saving ? 'Saving...' : getTranslation('save', language)}
                variant="primary"
                size="medium"
                onPress={handleCreatePurchase}
                style={styles.formButton}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundAlt,
  },
  header: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.accentLight,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  purchaseCard: {
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  purchaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  supplierName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  purchaseAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.accent,
  },
  purchaseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  purchaseDate: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  purchaseItems: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  purchaseNotes: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: 60,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalContent: {
    flex: 1,
  },
  formContainer: {
    padding: 16,
  },
  formInput: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 8,
  },
  productSelector: {
    marginBottom: 16,
  },
  productChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.gray300,
    marginRight: 8,
  },
  productChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  productChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  productChipTextActive: {
    color: colors.accent,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  formButton: {
    flex: 1,
  },
});
