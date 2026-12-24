import { FormScreen, useClose } from '@/components/FormScreen';
import { CloseIcon } from '@/components/icons';
import { ProductPicker } from '@/components/ProductPicker';
import { Button, Message, TextInput } from '@/components/ui';
import { useInventory } from '@/hooks/useInventory';
import { usePurchases } from '@/hooks/usePurchases';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney, parseMoney, parseQuantity } from '@/lib/money';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

interface TypedLine {
  productId: number;
  quantity: string;
  paid: string;
}

/** What a supplier delivered. The stock goes up, and the cost of a piece is worked out. */
export default function PurchaseScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useTranslation();
  const close = useClose('/purchases');
  const { products } = useInventory();
  const { createPurchase } = usePurchases();
  const { saving, error, save } = useSaving();
  const [supplierName, setSupplierName] = useState('');
  const [typed, setTyped] = useState<TypedLine[]>([]);
  const [otherCosts, setOtherCosts] = useState('');
  const [notes, setNotes] = useState('');
  const [checked, setChecked] = useState(false);

  const lines = typed.flatMap((line) => {
    const product = products.find((p) => p.id === line.productId);
    if (!product) return [];
    return [{ ...line, product, pieces: parseQuantity(line.quantity) || null, paidCents: parseMoney(line.paid) }];
  });
  const otherCostsCents = otherCosts.trim() ? parseMoney(otherCosts) : 0;
  const totalCents = lines.reduce((sum, line) => sum + (line.paidCents ?? 0), otherCostsCents ?? 0);

  const change = (productId: number, changes: Partial<TypedLine>) =>
    setTyped((all) => all.map((line) => (line.productId === productId ? { ...line, ...changes } : line)));

  const handleSave = () => {
    setChecked(true);
    const items = lines.flatMap(({ productId, pieces, paidCents }) =>
      pieces !== null && paidCents !== null ? [{ productId, quantity: pieces, lineTotalCents: paidCents }] : []
    );
    if (!supplierName.trim() || otherCostsCents === null || items.length < lines.length) return;
    save(async () => {
      await createPurchase({ supplierName, items, otherCostsCents, notes });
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

      {products.length > 0 ? (
        <ProductPicker
          label={t('findProducts')}
          products={products.filter((p) => !typed.some((line) => line.productId === p.id))}
          onPick={(p) => setTyped((all) => [...all, { productId: p.id, quantity: '', paid: '' }])}
        />
      ) : (
        <Text style={styles.none}>{t('noProducts')}</Text>
      )}
      {lines.map(({ product, quantity, paid, pieces, paidCents }) => (
        <View key={product.id} style={styles.line}>
          <View style={styles.lineHeader}>
            <Text style={styles.lineName}>{product.name}</Text>
            <Pressable
              hitSlop={10}
              onPress={() => setTyped((all) => all.filter((line) => line.productId !== product.id))}
              accessibilityRole="button"
              accessibilityLabel={`${t('remove')}: ${product.name}`}
            >
              <CloseIcon width={18} height={18} color={theme.textMuted} />
            </Pressable>
          </View>
          <TextInput
            label={t('quantityOf', { name: product.name })}
            placeholder="0"
            value={quantity}
            onChangeText={(text) => change(product.id, { quantity: text })}
            keyboardType="number-pad"
            error={checked && pieces === null ? t('errQuantity') : undefined}
          />
          <TextInput
            label={t('paidForAll')}
            placeholder="0.00"
            value={paid}
            onChangeText={(text) => change(product.id, { paid: text })}
            keyboardType="decimal-pad"
            hint={
              pieces !== null && paidCents !== null
                ? t('makesEach', { price: formatMoney(Math.round(paidCents / pieces)) })
                : undefined
            }
            error={checked && paidCents === null ? t('errAmount') : undefined}
          />
        </View>
      ))}

      <TextInput
        label={t('otherCosts')}
        placeholder="0.00"
        value={otherCosts}
        onChangeText={setOtherCosts}
        keyboardType="decimal-pad"
        error={checked && otherCostsCents === null ? t('errAmount') : undefined}
      />
      <TextInput label={t('notes')} value={notes} onChangeText={setNotes} maxLength={300} />
      <View style={styles.total}>
        <Text style={styles.totalText}>{t('total')}</Text>
        <Text style={styles.totalText}>{formatMoney(totalCents)}</Text>
      </View>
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
  none: { fontSize: 14, color: theme.textMuted, marginBottom: 16 },
  line: {
    padding: 14,
    paddingBottom: 0,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: 14,
  },
  lineHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  lineName: { flex: 1, fontSize: 16, fontWeight: '700', color: theme.text },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.highlightSoft,
  },
  totalText: { fontSize: 17, fontWeight: '800', color: theme.text },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  half: { flex: 1 },
}));
