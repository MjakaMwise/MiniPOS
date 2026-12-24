import { FormScreen, useClose } from '@/components/FormScreen';
import { ChevronRightIcon } from '@/components/icons';
import { Button, EmptyState, TextInput } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import type { SqlDatabase } from '@/database/client';
import { listSales } from '@/database/sales';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

const PAGE = 50;

export default function HistoryScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = useTranslation();
  const close = useClose('/sales');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  // One more than is shown tells whether there are older ones
  const sales = useLiveQuery(
    useCallback((db: SqlDatabase) => listSales(db, search, limit + 1), [search, limit])
  );

  return (
    <FormScreen title={t('pastSales')} onClose={close}>
      <TextInput
        label={t('searchSales')}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {sales?.slice(0, limit).map((sale) => (
        <Pressable
          key={sale.id}
          style={styles.row}
          onPress={() => router.push({ pathname: '/sale', params: { id: sale.id } })}
          accessibilityRole="button"
          accessibilityLabel={t('saleNumber', { number: sale.id })}
        >
          <View style={styles.info}>
            <Text style={styles.title}>{t('saleNumber', { number: sale.id })}</Text>
            <Text style={styles.sub}>{formatDate(sale.createdAt, language)}</Text>
            <Text style={styles.sub}>
              {[
                t('itemsCount', { count: sale.itemCount }),
                sale.paymentMethod === 'cash' ? t('cash') : `M-Pesa ${sale.mpesaCode}`,
                sale.staffName,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <View style={styles.right}>
            <Text style={[styles.amount, sale.cancelledAt !== null && styles.struck]}>
              {formatMoney(sale.totalCents)}
            </Text>
            {sale.cancelledAt !== null ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{t('cancelled')}</Text>
              </View>
            ) : null}
          </View>
          <ChevronRightIcon width={18} height={18} color={theme.textMuted} />
        </Pressable>
      ))}
      {sales?.length === 0 ? (
        <EmptyState icon="🧾" title={search.trim() ? t('noSalesFound') : t('noSales')} />
      ) : null}
      {sales && sales.length > limit ? (
        <Button
          title={t('showOlder')}
          variant="secondary"
          onPress={() => setLimit(limit + PAGE)}
          style={styles.older}
        />
      ) : null}
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  info: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 2 },
  sub: { fontSize: 13, lineHeight: 18, color: theme.textMuted },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontSize: 15, fontWeight: '700', color: theme.text },
  struck: { textDecorationLine: 'line-through', color: theme.textMuted },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: theme.dangerSoft,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: theme.danger },
  older: { marginTop: 20 },
}));
