import { FormScreen, useClose } from '@/components/FormScreen';
import { Section } from '@/components/Section';
import { Button, Choice, Message, TextInput } from '@/components/ui';
import { formatDate, type TranslationKey } from '@/constants/i18n';
import type { SqlDatabase } from '@/database/client';
import { listCorrections, type CorrectionReason, type Product } from '@/database/products';
import { useInventory } from '@/hooks/useInventory';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { parseQuantity } from '@/lib/money';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

const REASONS: Record<CorrectionReason, TranslationKey> = {
  counted: 'reasonCounted',
  broken: 'reasonBroken',
  missing: 'reasonMissing',
  own_use: 'reasonOwnUse',
  other: 'reasonOther',
};

/** /stock?id=3 : sets the stock of a product to what was counted. */
export default function StockScreen() {
  const id = Number(useLocalSearchParams<{ id?: string }>().id);
  const { t } = useTranslation();
  const close = useClose('/inventory');
  const { allProducts, loading } = useInventory();
  const product = allProducts.find((p) => p.id === id);

  return (
    <FormScreen title={t('correctStock')} onClose={close}>
      {product ? (
        <CorrectionForm product={product} onClose={close} />
      ) : loading ? null : (
        <Message text={t('errProductGone')} />
      )}
    </FormScreen>
  );
}

function CorrectionForm({ product, onClose }: { product: Product; onClose: () => void }) {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const { correctStock } = useInventory();
  const { saving, error, save } = useSaving();
  const [count, setCount] = useState('');
  const [reason, setReason] = useState<CorrectionReason | null>(null);
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  const { id, stockQuantity } = product;
  const corrections = useLiveQuery(useCallback((db: SqlDatabase) => listCorrections(db, id), [id]));

  const newStock = parseQuantity(count);
  const noteMissing = reason === 'other' && !note.trim();

  const handleSave = () => {
    setChecked(true);
    if (newStock === null || !reason || noteMissing) return;
    save(async () => {
      await correctStock({ productId: id, expectedStock: stockQuantity, newStock, reason, note });
      onClose();
    });
  };

  return (
    <>
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.now}>{t('stockNow', { count: stockQuantity })}</Text>
      <TextInput
        label={t('countedStock')}
        placeholder={String(stockQuantity)}
        value={count}
        onChangeText={setCount}
        keyboardType="number-pad"
        error={checked && newStock === null ? t('errStock') : undefined}
      />
      <Text style={styles.label}>{t('reason')}</Text>
      <Choice
        label={t('reason')}
        options={Object.entries(REASONS).map(([value, key]) => ({
          value: value as CorrectionReason,
          label: t(key),
        }))}
        value={reason}
        onChange={setReason}
        wrap
      />
      {checked && !reason ? <Message text={t('errChooseReason')} /> : null}
      <View style={styles.space} />
      <TextInput
        label={reason === 'other' ? t('note') : t('noteOptional')}
        value={note}
        onChangeText={setNote}
        maxLength={120}
        error={checked && noteMissing ? t('errReason') : undefined}
      />
      {error ? <Message text={error} /> : null}
      <Button title={saving ? t('saving') : t('save')} onPress={handleSave} disabled={saving} />

      {corrections && corrections.length > 0 ? (
        <Section title={t('corrections')}>
          {corrections.map((c) => (
            <View key={c.id} style={styles.row}>
              <Text style={styles.rowTitle}>
                {c.stockBefore} → {c.stockAfter} · {t(REASONS[c.reason])}
              </Text>
              <Text style={styles.rowSub}>
                {[formatDate(c.createdAt, language), c.staffName, c.note].filter(Boolean).join(' · ')}
              </Text>
            </View>
          ))}
        </Section>
      ) : null}
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  name: { fontSize: 20, fontWeight: '800', color: theme.text },
  now: { fontSize: 15, color: theme.textSecondary, marginTop: 4, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 8 },
  space: { height: 16 },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.divider },
  rowTitle: { fontSize: 15, fontWeight: '600', color: theme.text },
  rowSub: { fontSize: 13, lineHeight: 19, color: theme.textMuted },
}));
