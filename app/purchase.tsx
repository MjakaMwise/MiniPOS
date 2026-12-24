import { FormScreen, useClose } from '@/components/FormScreen';
import { Button, Message, TextInput } from '@/components/ui';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { parseMoney, parseQuantity } from '@/lib/money';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function PurchaseScreen() {
  const styles = useStyles();
  const { t } = useTranslation();
  const close = useClose('/purchases');
  const { products } = useInventory();
  const { createPurchase } = usePurchases();
  const { saving, error, save } = useSaving();
  const [supplierName, setSupplierName] = useState('');
  const [total, setTotal] = useState('');
  const [notes, setNotes] = useState('');
  /** Typed quantity for each chosen product */
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);

  const totalCents = parseMoney(total);
  const chosen = products.filter((p) => p.id in quantities);
  const quantityOf = (id: number) => parseQuantity(quantities[id]) || null;

  const toggle = (id: number) =>
    setQuantities(({ [id]: typed, ...others }) =>
      typed === undefined ? { ...others, [id]: '' } : others
    );

  const handleSave = () => {
    setChecked(true);
    const items = chosen.flatMap((p) => {
      const quantity = quantityOf(p.id);
      return quantity ? [{ productId: p.id, quantity }] : [];
    });
    if (!supplierName.trim() || totalCents === null || items.length < chosen.length) return;
    save(async () => {
      await createPurchase({ supplierName, totalCents, notes, items });
      close();
    });
  };

  return (
    <FormScreen title={t('recordPurchase')} onClose={close}>
      <TextInput
        label={t('supplierName')}
        value={supplierName}
        onChangeText={setSupplierName}
        maxLength={80}
        error={checked && !supplierName.trim() ? t('errSupplier') : undefined}
      />
      <TextInput
        label={t('amountPaid')}
        placeholder="0.00"
        value={total}
        onChangeText={setTotal}
        keyboardType="decimal-pad"
        error={checked && totalCents === null ? t('errAmount') : undefined}
      />

      <Text style={styles.label}>{t('stockToAdd')}</Text>
      <View style={styles.chips}>
        {products.map((p) => {
          const active = p.id in quantities;
          return (
            <Pressable
              key={p.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => toggle(p.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.name}</Text>
            </Pressable>
          );
        })}
        {products.length === 0 ? <Text style={styles.none}>{t('noProducts')}</Text> : null}
      </View>
      {chosen.map((p) => (
        <TextInput
          key={p.id}
          label={t('quantityOf', { name: p.name })}
          placeholder="0"
          value={quantities[p.id]}
          onChangeText={(text) => setQuantities((all) => ({ ...all, [p.id]: text }))}
          keyboardType="number-pad"
          error={checked && !quantityOf(p.id) ? t('errQuantity') : undefined}
        />
      ))}

      <TextInput label={t('notes')} value={notes} onChangeText={setNotes} maxLength={300} />
      {error ? <Message text={error} /> : null}
      <View style={styles.buttons}>
        <Button title={t('cancel')} variant="secondary" onPress={close} style={styles.half} />
        <Button
          title={saving ? t('saving') : t('save')}
          onPress={handleSave}
          disabled={saving}
          style={styles.half}
        />
      </View>
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  label: { fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.border,
  },
  chipActive: { borderColor: theme.accent, backgroundColor: theme.accentSoft },
  chipText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  chipTextActive: { color: theme.accent },
  none: { fontSize: 14, color: theme.textMuted },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  half: { flex: 1 },
}));
