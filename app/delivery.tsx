import { CancelRecord } from '@/components/CancelRecord';
import { FormScreen, useClose } from '@/components/FormScreen';
import { AmountRow } from '@/components/Section';
import { Message } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import type { SqlDatabase } from '@/database/client';
import { getPurchase } from '@/database/purchases';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { usePurchases } from '@/hooks/usePurchases';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

/** /delivery?id=3 : what a supplier brought, and what it cost. */
export default function DeliveryScreen() {
  const styles = useStyles();
  const id = Number(useLocalSearchParams<{ id?: string }>().id);
  const { t, language } = useTranslation();
  const close = useClose('/purchases');
  const { cancelPurchase } = usePurchases();
  const found = useLiveQuery(useCallback((db: SqlDatabase) => getPurchase(db, id), [id]));

  if (!found) {
    return (
      <FormScreen title={t('purchases')} onClose={close}>
        {found === null ? <Message text={t('errRecordGone')} /> : null}
      </FormScreen>
    );
  }
  const { purchase, items } = found;
  const otherCents = purchase.totalCents - items.reduce((sum, item) => sum + (item.lineTotalCents ?? 0), 0);
  const complete = items.every((item) => item.lineTotalCents !== null);

  return (
    <FormScreen title={t('delivery', { number: purchase.id })} onClose={close}>
      {purchase.cancelledAt !== null ? (
        <View style={styles.cancelled}>
          <Text style={styles.cancelledText}>
            {t('cancelledOn', { date: formatDate(purchase.cancelledAt, language) })}:{' '}
            {purchase.cancelReason}
          </Text>
        </View>
      ) : null}
      <Text style={styles.supplier}>{purchase.supplierName}</Text>
      <Text style={styles.sub}>{formatDate(purchase.createdAt, language)}</Text>
      {purchase.notes ? <Text style={styles.sub}>{purchase.notes}</Text> : null}
      <View style={styles.space} />
      {items.map((item) => (
        <AmountRow
          key={item.id}
          label={`${item.quantity} × ${item.productName}`}
          hint={
            item.lineTotalCents !== null
              ? t('eachPrice', { price: formatMoney(Math.round(item.lineTotalCents / item.quantity)) })
              : undefined
          }
          amount={item.lineTotalCents !== null ? formatMoney(item.lineTotalCents) : '–'}
        />
      ))}
      {complete && otherCents > 0 ? (
        <AmountRow label={t('otherCostsShort')} amount={formatMoney(otherCents)} />
      ) : null}
      <AmountRow label={t('total')} amount={formatMoney(purchase.totalCents)} strong />
      {purchase.cancelledAt === null ? (
        <CancelRecord
          title={t('cancelDelivery')}
          hint={t('cancelDeliveryHint')}
          onCancel={(reason) => cancelPurchase(purchase.id, reason)}
        />
      ) : null}
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  supplier: { fontSize: 20, fontWeight: '800', color: theme.text },
  sub: { fontSize: 14, lineHeight: 21, color: theme.textSecondary },
  space: { height: 14 },
  cancelled: { padding: 14, borderRadius: 12, backgroundColor: theme.dangerSoft, marginBottom: 14 },
  cancelledText: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: theme.danger },
}));
