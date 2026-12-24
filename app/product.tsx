import { BarcodeScanner } from '@/components/BarcodeScanner';
import { FormScreen, useClose } from '@/components/FormScreen';
import { BarcodeIcon } from '@/components/icons';
import { Button, Message, TextInput } from '@/components/ui';
import type { Product } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { moneyToText, parseMoney, parseQuantity } from '@/lib/money';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

/** /product adds a product, /product?id=3 changes it. */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const close = useClose('/inventory');
  const { products, loading } = useInventory();
  const product = products.find((p) => String(p.id) === id);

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
  const { addProduct, updateProduct, deleteProduct } = useInventory();
  const { saving, error, save } = useSaving();
  const [name, setName] = useState(product?.name ?? '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [price, setPrice] = useState(product ? moneyToText(product.priceCents) : '');
  const [stock, setStock] = useState(product ? String(product.stockQuantity) : '');
  const [barcode, setBarcode] = useState(product?.barcode ?? '');
  const [checked, setChecked] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const priceCents = parseMoney(price);
  const stockQuantity = parseQuantity(stock);

  const handleSave = () => {
    setChecked(true);
    if (!name.trim() || priceCents === null || stockQuantity === null) return;
    const input = { name, category, priceCents, stockQuantity, barcode };
    save(async () => {
      if (product) await updateProduct(product.id, input);
      else await addProduct(input);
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
        label={t('stock')}
        placeholder="0"
        value={stock}
        onChangeText={setStock}
        keyboardType="number-pad"
        error={checked && stockQuantity === null ? t('errStock') : undefined}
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
      {product ? (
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
  delete: { gap: 10, marginTop: 40 },
}));
