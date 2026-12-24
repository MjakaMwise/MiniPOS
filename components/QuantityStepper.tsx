import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import type { Product } from '@/database/products';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { parseQuantity } from '@/lib/money';

interface StepperProps {
  product: Product;
  quantity: number;
  onChange: (quantity: number) => void;
}

/** Minus, the number itself (tap it to type), and plus. The cart limits it to the stock. */
export function QuantityStepper({ product, quantity, onChange }: StepperProps) {
  const styles = useStyles();
  const { t } = useTranslation();
  const [typed, setTyped] = useState<string | null>(null);
  const full = quantity >= product.stockQuantity;

  // Each digit counts at once: a tap on Checkout may come while the keyboard is still open
  const type = (text: string) => {
    const number = parseQuantity(text);
    if (number === null || number === 0) return setTyped(text);
    setTyped(String(Math.min(number, product.stockQuantity)));
    onChange(number);
  };
  const step = (change: number) => {
    setTyped(null);
    onChange(quantity + change);
  };

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.button}
        hitSlop={4}
        onPress={() => step(-1)}
        accessibilityRole="button"
        accessibilityLabel={`${t('fewer')}: ${product.name}`}
      >
        <Text style={styles.buttonText}>−</Text>
      </Pressable>
      <TextInput
        style={styles.input}
        value={typed ?? String(quantity)}
        onFocus={() => setTyped(String(quantity))}
        onChangeText={type}
        onBlur={() => setTyped(null)}
        keyboardType="number-pad"
        selectTextOnFocus
        maxLength={6}
        accessibilityLabel={`${t('quantity')}: ${product.name}`}
      />
      <Pressable
        style={[styles.button, styles.plus, full && styles.disabled]}
        hitSlop={4}
        disabled={full}
        onPress={() => step(1)}
        accessibilityRole="button"
        accessibilityState={{ disabled: full }}
        accessibilityLabel={`${t('more')}: ${product.name}`}
      >
        <Text style={[styles.buttonText, styles.plusText]}>+</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: theme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plus: { backgroundColor: theme.accent, borderColor: theme.accent },
  disabled: { opacity: 0.35 },
  buttonText: { fontSize: 18, fontWeight: '700', color: theme.text, lineHeight: 21 },
  plusText: { color: theme.onAccent },
  input: {
    width: 44,
    paddingVertical: 6,
    paddingHorizontal: 0,
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    textAlign: 'center',
  },
}));
