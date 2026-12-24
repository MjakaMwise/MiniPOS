import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BarcodeScanner } from '@/components/BarcodeScanner';
import { BarcodeIcon } from '@/components/icons';
import { Message, TextInput } from '@/components/ui';
import { isLow, type Product } from '@/database/products';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { searchProducts } from '@/lib/cart';

const SHOWN = 8;

/** Finds products by name or barcode. Before anything is typed, those that run low stand first. */
export function ProductPicker({
  label,
  products,
  onPick,
}: {
  label: string;
  products: Product[];
  onPick: (product: Product) => void;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');

  const found = query.trim()
    ? searchProducts(products, query)
    : [...products].sort((a, b) => Number(isLow(b)) - Number(isLow(a)));

  const pick = (product: Product) => {
    setQuery('');
    setMessage('');
    onPick(product);
  };

  return (
    <View style={styles.picker}>
      <TextInput
        label={label}
        placeholder={t('searchProducts')}
        value={query}
        onChangeText={setQuery}
        // A scanner on a cable types the barcode and presses Enter
        onSubmitEditing={() => query.trim() && found.length === 1 && pick(found[0])}
        submitBehavior="submit"
        autoCorrect={false}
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
      {message ? <Message text={message} /> : null}
      <View style={styles.chips}>
        {found.slice(0, SHOWN).map((product) => (
          <Pressable
            key={product.id}
            style={styles.chip}
            onPress={() => pick(product)}
            accessibilityRole="button"
            accessibilityLabel={product.name}
          >
            <Text style={styles.chipText}>+ {product.name}</Text>
          </Pressable>
        ))}
        {found.length === 0 ? (
          <Text style={styles.none}>{query.trim() ? t('noProductsFound') : ''}</Text>
        ) : null}
      </View>
      {scanning ? (
        <BarcodeScanner
          onClose={() => setScanning(false)}
          onScan={(code) => {
            setScanning(false);
            const product = products.find((p) => p.barcode === code);
            if (product) pick(product);
            else setMessage(t('scanUnknown', { code }));
          }}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  picker: { marginBottom: 16 },
  scan: {
    width: 48,
    borderRadius: 10,
    backgroundColor: theme.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.border,
  },
  chipText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  none: { fontSize: 14, color: theme.textMuted },
}));
