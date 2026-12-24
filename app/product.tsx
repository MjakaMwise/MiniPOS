import { BarcodeScanner } from '@/components/BarcodeScanner';
import { FormScreen, useClose } from '@/components/FormScreen';
import { BarcodeIcon } from '@/components/icons';
import { Button, Message, TextInput } from '@/components/ui';
import type { SqlDatabase } from '@/database/client';
import { isProductUsed, LOW_AT, type Product } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { moneyToText, parseMoney, parseQuantity } from '@/lib/money';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

/** /product adds a product, /product?id=3 changes it. */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const close = useClose('/inventory');
  const { allProducts, loading } = useInventory();
  const product = allProducts.find((p) => String(p.id) === id);

  return (
    <FormScreen title={id ? t('editProduct') : t('addProduct')} onClose={close}>
      {id && !product ? (
        loading ? null : <Message text={t('errProductGone')} />
      ) : (
        <ProductForm key={id ?? 'new'} product={product} onClose={close} />
      )}
    </FormScreen>
  );
}

function ProductForm({ product, onClose }: { product?: Product; onClose: () => void }) {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useTranslation();
  const { addProduct, updateProduct, setProductActive, deleteProduct } = useInventory();
  const router = useRouter();
  const { saving, error, save } = useSaving();
  const [name, setName] = useState(product?.name ?? '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [price, setPrice] = useState(product ? moneyToText(product.priceCents) : '');
  const [cost, setCost] = useState(
    product && product.costCents !== null ? moneyToText(product.costCents) : ''
  );
  const [stock, setStock] = useState('');
  const [lowAt, setLowAt] = useState(String(product?.lowAt ?? LOW_AT));
  const [barcode, setBarcode] = useState(product?.barcode ?? '');
  const [checked, setChecked] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const priceCents = parseMoney(price);
  const costCents = cost.trim() ? parseMoney(cost) : null;
  const costWrong = !!cost.trim() && costCents === null;
  const lowNumber = parseQuantity(lowAt);
  const stockQuantity = parseQuantity(stock);
  const id = product?.id;
  const used = useLiveQuery(
    useCallback(
      (db: SqlDatabase) => (id === undefined ? Promise.resolve(false) : isProductUsed(db, id)),
      [id]
    )
  );

  const handleSave = () => {
    setChecked(true);
    if (!name.trim() || priceCents === null || costWrong || lowNumber === null) return;
    if (!product && stockQuantity === null) return;
    const input = { name, category, priceCents, costCents, lowAt: lowNumber, barcode };
    save(async () => {
      if (product) await updateProduct(product.id, input);
      else await addProduct({ ...input, stockQuantity: stockQuantity! });
      onClose();
    });
  };

  const handleDelete = () => {
    if (!product) return;
    if (!deleting) return setDeleting(true);
    save(async () => {
      await deleteProduct(product.id);
      onClose();
    });
  };

  return (
    <>
      {product && !product.active ? (
        <View style={styles.off}>
          <Text style={styles.offTitle}>{t('switchedOff')}</Text>
          <Text style={styles.offText}>{t('productOffHint')}</Text>
          <Button
            title={t('switchOn')}
            onPress={() => save(() => setProductActive(product.id, true))}
            disabled={saving}
          />
        </View>
      ) : null}
      <TextInput
        label={t('productName')}
        placeholder={t('productNameExample')}
        value={name}
        onChangeText={setName}
        maxLength={80}
        error={checked && !name.trim() ? t('errName') : undefined}
      />
      <TextInput
        label={t('category')}
        placeholder={t('categoryExample')}
        value={category}
        onChangeText={setCategory}
        maxLength={40}
      />
      <TextInput
        label={t('priceKsh')}
        placeholder="0.00"
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        error={checked && priceCents === null ? t('errPrice') : undefined}
      />
      <TextInput
        label={t('costKsh')}
        hint={t('costHint')}
        placeholder="0.00"
        value={cost}
        onChangeText={setCost}
        keyboardType="decimal-pad"
        error={checked && costWrong ? t('errPrice') : undefined}
      />
      {product ? (
        <View style={styles.stock}>
          <Text style={styles.stockText}>{t('stockNow', { count: product.stockQuantity })}</Text>
          <Button
            title={t('correctStock')}
            variant="secondary"
            size="small"
            onPress={() => router.push({ pathname: '/stock', params: { id: product.id } })}
          />
        </View>
      ) : (
        <TextInput
          label={t('stock')}
          placeholder="0"
          value={stock}
          onChangeText={setStock}
          keyboardType="number-pad"
          error={checked && stockQuantity === null ? t('errStock') : undefined}
        />
      )}
      <TextInput
        label={t('lowAt')}
        hint={t('lowAtHint')}
        value={lowAt}
        onChangeText={setLowAt}
        keyboardType="number-pad"
        error={checked && lowNumber === null ? t('errStock') : undefined}
      />
      <TextInput
        label={t('barcode')}
        placeholder={t('barcodeExample')}
        value={barcode}
        onChangeText={setBarcode}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={64}
        right={
          <Pressable
            style={styles.scan}
            onPress={() => setScanning(true)}
            accessibilityRole="button"
            accessibilityLabel={t('scanBarcode')}
          >
            <BarcodeIcon width={22} height={22} color={theme.onAccent} />
          </Pressable>
        }
      />
      {error ? <Message text={error} /> : null}
      <View style={styles.buttons}>
        <Button title={t('cancel')} variant="secondary" onPress={onClose} style={styles.half} />
        <Button
          title={saving ? t('saving') : t('save')}
          onPress={handleSave}
          disabled={saving}
          style={styles.half}
        />
      </View>
      {product?.active ? (
        <View style={styles.delete}>
          <Text style={styles.offText}>{t('switchOffHint')}</Text>
          <Button
            title={t('switchOff')}
            variant="danger"
            onPress={() =>
              save(async () => {
                await setProductActive(product.id, false);
                onClose();
              })
            }
            disabled={saving}
          />
        </View>
      ) : null}
      {product && used === false ? (
        <View style={styles.delete}>
          {deleting ? <Message text={t('deleteProductSure')} /> : null}
          <Button
            title={t('deleteProduct')}
            variant="danger"
            onPress={handleDelete}
            disabled={saving}
          />
        </View>
      ) : null}
      {scanning ? (
        <BarcodeScanner
          onClose={() => setScanning(false)}
          onScan={(code) => {
            setBarcode(code);
            setScanning(false);
          }}
        />
      ) : null}
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  scan: {
    width: 48,
    borderRadius: 10,
    backgroundColor: theme.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  half: { flex: 1 },
  stock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  stockText: { flex: 1, fontSize: 16, fontWeight: '700', color: theme.text },
  off: { gap: 8, padding: 16, borderRadius: 14, backgroundColor: theme.warningSoft, marginBottom: 20 },
  offTitle: { fontSize: 15, fontWeight: '700', color: theme.warning },
  offText: { fontSize: 14, lineHeight: 20, color: theme.textSecondary },
  delete: { gap: 10, marginTop: 32 },
}));
