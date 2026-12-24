import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Message } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import type { CheckedBackup, RecordCounts } from '@/database/backup';
import { useBackup } from '@/hooks/useBackup';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';

/** Choose a file, see what is in it and what it replaces, and only then load it. */
export function RestoreBackup({ onLoaded }: { onLoaded: (shopName: string) => void }) {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const { onDevice, choose, load } = useBackup();
  const { saving, error, save } = useSaving();
  const [file, setFile] = useState<CheckedBackup | null>(null);
  const hasRecords = !!onDevice && onDevice.products + onDevice.sales + onDevice.purchases > 0;

  const handleChoose = () => save(async () => setFile(await choose()));
  const handleLoad = () =>
    save(async () => {
      if (!file) return;
      await load(file);
      setFile(null);
      onLoaded(file.shopName);
    });

  const describe = (counts: RecordCounts) => (
    <Text style={styles.text}>
      {t('backupCounts', {
        products: counts.products,
        sales: counts.sales,
        purchases: counts.purchases,
      })}
      {counts.lastSaleAt !== null
        ? `\n${t('backupLastSale', { date: formatDate(counts.lastSaleAt, language) })}`
        : ''}
    </Text>
  );

  if (!file) {
    return (
      <View style={styles.box}>
        <Text style={styles.text}>{t('backupLoadText')}</Text>
        {error ? <Message text={error} /> : null}
        <Button
          title={saving ? t('checking') : t('backupChoose')}
          variant="secondary"
          onPress={handleChoose}
          disabled={saving}
        />
      </View>
    );
  }
  return (
    <View style={[styles.box, styles.compare]}>
      <Text style={styles.title}>
        {t('backupInFile', { shop: file.shopName, date: formatDate(file.createdAt, language) })}
      </Text>
      {describe(file.counts)}
      {hasRecords ? (
        <>
          <Text style={styles.title}>{t('backupOnPhone')}</Text>
          {describe(onDevice)}
          <Message text={t('backupWarning')} />
        </>
      ) : null}
      {error ? <Message text={error} /> : null}
      <Button
        title={saving ? t('saving') : hasRecords ? t('backupReplace') : t('backupLoad')}
        variant={hasRecords ? 'danger' : 'primary'}
        onPress={handleLoad}
        disabled={saving}
      />
      <Button title={t('cancel')} variant="secondary" onPress={() => setFile(null)} disabled={saving} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  box: { gap: 12 },
  compare: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  title: { fontSize: 15, fontWeight: '700', color: theme.text },
  text: { fontSize: 14, lineHeight: 21, color: theme.textSecondary },
}));
