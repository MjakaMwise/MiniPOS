import { CancelRecord } from '@/components/CancelRecord';
import { FormScreen, useClose } from '@/components/FormScreen';
import { AmountRow } from '@/components/Section';
import { Button, Message } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import type { SqlDatabase } from '@/database/client';
import { cancelSale, getSale } from '@/database/sales';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { printPage, shareText } from '@/lib/files';
import { makeReceipt, receiptHtml, receiptText } from '@/lib/receipt';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

/** /sale?id=3 : the receipt of a sale. */
export default function SaleScreen() {
  const styles = useStyles();
  const id = Number(useLocalSearchParams<{ id?: string }>().id);
  const { t, language } = useTranslation();
  const close = useClose('/history');
  const { settings, isOwner, ownerWrite, user } = useAppContext();
  const { saving, error, save } = useSaving();
  const [copied, setCopied] = useState(false);
  const record = useLiveQuery(useCallback((db: SqlDatabase) => getSale(db, id), [id]));

  if (!record) {
    return (
      <FormScreen title={t('receipt')} onClose={close}>
        {record === null ? <Message text={t('errRecordGone')} /> : null}
      </FormScreen>
    );
  }

  const receipt = makeReceipt(record, settings, t, (time) => formatDate(time, language));
  const [shopName, ...shopDetails] = receipt.shop;

  return (
    <FormScreen title={receipt.number} onClose={close}>
      {receipt.cancelled ? (
        <View style={styles.cancelled}>
          <Text style={styles.cancelledText}>{receipt.cancelled}</Text>
        </View>
      ) : null}
      <View style={styles.paper}>
        <Text style={styles.shop}>{shopName}</Text>
        {shopDetails.map((line) => (
          <Text key={line} style={styles.center}>
            {line}
          </Text>
        ))}
        <Text style={styles.about}>{[receipt.number, ...receipt.about].join('\n')}</Text>
        {receipt.items.map((item, index) => (
          <AmountRow key={index} label={item.name} hint={item.count} amount={item.amount} />
        ))}
        <View style={styles.space} />
        {receipt.totals.map((row) => (
          <AmountRow key={row.label} {...row} />
        ))}
        <View style={styles.space} />
        {receipt.payment.map((row) => (
          <AmountRow key={row.label} {...row} />
        ))}
        <Text style={styles.thanks}>{receipt.thanks}</Text>
      </View>

      {error ? <Message text={error} /> : null}
      {copied ? <Text style={styles.copied}>{t('copied')}</Text> : null}
      <View style={styles.buttons}>
        <Button
          title={t('share')}
          onPress={() =>
            save(async () => setCopied((await shareText(receiptText(receipt))) === 'copied'))
          }
          disabled={saving}
          style={styles.half}
        />
        <Button
          title={t('print')}
          variant="secondary"
          onPress={() => save(() => printPage(receiptHtml(receipt)))}
          disabled={saving}
          style={styles.half}
        />
      </View>

      {isOwner && !receipt.cancelled ? (
        <CancelRecord
          title={t('cancelSale')}
          hint={t('cancelSaleHint')}
          onCancel={(reason) =>
            ownerWrite((db) => cancelSale(db, { id, reason, staffName: user?.name ?? '' }))
          }
        />
      ) : null}
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  paper: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  shop: { fontSize: 19, fontWeight: '800', color: theme.text, textAlign: 'center' },
  center: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 2 },
  about: { fontSize: 14, lineHeight: 21, color: theme.textSecondary, marginVertical: 14 },
  space: { height: 14 },
  thanks: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 16 },
  cancelled: { padding: 14, borderRadius: 12, backgroundColor: theme.dangerSoft, marginBottom: 14 },
  cancelledText: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: theme.danger },
  copied: { fontSize: 14, fontWeight: '600', color: theme.accent, marginTop: 12 },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  half: { flex: 1 },
}));
