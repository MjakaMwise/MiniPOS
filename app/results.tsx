import { FormScreen, useClose } from '@/components/FormScreen';
import { AmountRow, Section } from '@/components/Section';
import { Button, Choice, Message } from '@/components/ui';
import { formatPeriod } from '@/constants/i18n';
import type { SqlDatabase } from '@/database/client';
import { periodOf, readReport, type ReportPeriod } from '@/database/reports';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { formatMoney } from '@/lib/money';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

/** What the shop sold and earned in a day or a month. */
export default function ResultsScreen() {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const close = useClose('/home');
  const [kind, setKind] = useState<ReportPeriod>('day');
  /** A moment in the period that is shown, or null for the period of now */
  const [moment, setMoment] = useState<number | null>(null);

  const query = useCallback(
    async (db: SqlDatabase) => {
      const now = Date.now();
      const { start, end } = periodOf(kind, moment ?? now);
      return { kind, start, isNow: end > now, ...(await readReport(db, start, end)) };
    },
    [kind, moment]
  );
  const report = useLiveQuery(query);

  const move = (steps: number) => {
    if (report) setMoment(periodOf(report.kind, report.start, steps).start);
  };

  return (
    <FormScreen title={t('results')} onClose={close}>
      <Choice
        label={t('results')}
        options={[
          { value: 'day', label: t('day') },
          { value: 'month', label: t('month') },
        ]}
        value={kind}
        onChange={(value) => {
          // The month of the day that was shown. Back in days it is today again
          setKind(value);
          if (value === 'day') setMoment(null);
        }}
      />
      {report ? (
        <>
          <View style={styles.period}>
            <Button title="‹" accessibilityLabel={t('earlier')} variant="secondary" size="small" onPress={() => move(-1)} />
            <Text style={styles.periodText} accessibilityRole="header">
              {formatPeriod(report.kind, report.start, language)}
            </Text>
            <Button
              title="›"
              accessibilityLabel={t('later')}
              variant="secondary"
              size="small"
              onPress={() => move(1)}
              disabled={report.isNow}
            />
          </View>

          <View style={styles.cards}>
            <View style={[styles.card, styles.soldCard]}>
              <Text style={styles.cardLabel}>{t('sold')}</Text>
              <Text style={styles.cardValue}>{formatMoney(report.soldCents)}</Text>
              <Text style={styles.cardLabel}>{t('salesCount', { count: report.saleCount })}</Text>
            </View>
            <View style={[styles.card, styles.profitCard]}>
              <Text style={styles.cardLabel}>{t('profit')}</Text>
              <Text style={styles.cardValue}>{formatMoney(report.profitCents)}</Text>
            </View>
          </View>
          {report.piecesWithoutCost > 0 ? (
            <Message text={t('profitTooHigh', { count: report.piecesWithoutCost })} />
          ) : null}

          <View style={styles.rows}>
            <AmountRow label={t('cash')} amount={formatMoney(report.cashCents)} />
            <AmountRow label="M-Pesa" amount={formatMoney(report.mpesaCents)} />
            {report.discountCents > 0 ? (
              <AmountRow label={t('discount')} amount={formatMoney(-report.discountCents)} />
            ) : null}
            {report.taxCents > 0 ? (
              <AmountRow label={t('tax')} amount={formatMoney(report.taxCents)} />
            ) : null}
            <AmountRow label={t('costOfGoods')} amount={formatMoney(report.costCents)} />
            <AmountRow label={t('spentOnPurchases')} amount={formatMoney(report.spentCents)} />
            {report.cancelledCount > 0 ? (
              <AmountRow
                label={t('cancelledSales', { count: report.cancelledCount })}
                amount={formatMoney(report.cancelledCents)}
              />
            ) : null}
          </View>
          <Text style={styles.note}>{t('profitNote')}</Text>

          {report.kind === 'month' && report.days.length > 0 ? (
            <Section title={t('eachDay')}>
              {[...report.days].reverse().map((day) => (
                <AmountRow
                  key={day.start}
                  label={formatPeriod('day', day.start, language)}
                  hint={`${t('salesCount', { count: day.saleCount })} · ${t('profit')}: ${formatMoney(day.profitCents)}`}
                  amount={formatMoney(day.soldCents)}
                  onPress={() => {
                    setKind('day');
                    setMoment(day.start);
                  }}
                />
              ))}
            </Section>
          ) : null}
          {report.products.length > 0 ? (
            <Section title={t('bestProducts')}>
              {report.products.map((product, index) => (
                <AmountRow
                  key={index}
                  label={`${product.quantity} × ${product.name}`}
                  amount={formatMoney(product.soldCents)}
                />
              ))}
              <Text style={styles.note}>{t('beforeDiscount')}</Text>
            </Section>
          ) : null}
          {report.staff.length > 0 ? (
            <Section title={t('byPerson')}>
              {report.staff.map((person) => (
                <AmountRow
                  key={person.name}
                  label={person.name || t('unknownPerson')}
                  hint={`${t('salesCount', { count: person.saleCount })} · ${t('inCash', { amount: formatMoney(person.cashCents) })}`}
                  amount={formatMoney(person.soldCents)}
                />
              ))}
            </Section>
          ) : null}
        </>
      ) : null}
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  period: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginVertical: 18,
  },
  periodText: { flex: 1, fontSize: 17, fontWeight: '700', color: theme.text, textAlign: 'center' },
  cards: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  card: { flex: 1, borderRadius: 18, padding: 14, gap: 6 },
  soldCard: { backgroundColor: theme.accentSoft },
  profitCard: { backgroundColor: theme.highlightSoft },
  cardLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  cardValue: { fontSize: 19, fontWeight: '800', color: theme.text },
  rows: { marginTop: 8 },
  note: { fontSize: 13, lineHeight: 19, color: theme.textMuted, marginTop: 10 },
}));
