import { FormScreen, useClose } from '@/components/FormScreen';
import { Button, Choice, Message, TextInput } from '@/components/ui';
import type { TranslationKey } from '@/constants/i18n';
import type { Payment, SavedSale } from '@/database/sales';
import { useCart } from '@/hooks/useCart';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { ShopError } from '@/lib/errors';
import {
  calculateSale,
  formatMoney,
  formatRate,
  moneyToText,
  parseMoney,
  parseRate,
  readMpesaCode,
  suggestCash,
  type Discount,
  type SaleTotals,
} from '@/lib/money';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function CheckoutScreen() {
  const { t } = useTranslation();
  const close = useClose('/sales');
  const { lines, loading } = useCart();
  const [sale, setSale] = useState<SavedSale | null>(null);

  // After a reload in the browser the cart is empty
  if (!sale && !loading && lines.length === 0) return <Redirect href="/sales" />;

  return (
    <FormScreen title={t('payment')} onClose={close}>
      {sale ? (
        <SaleDone sale={sale} onClose={close} />
      ) : loading ? null : (
        <PaymentForm onSold={setSale} />
      )}
    </FormScreen>
  );
}

function PaymentForm({ onSold }: { onSold: (sale: SavedSale) => void }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const { lines, tax, mayDiscount, sell } = useCart();
  const { saving, error, save } = useSaving();
  const [discountType, setDiscountType] = useState<Discount['type']>('amount');
  const [discountText, setDiscountText] = useState('');
  const [method, setMethod] = useState<Payment['method'] | null>(null);
  const [cashText, setCashText] = useState('');
  const [codeText, setCodeText] = useState('');
  const [checked, setChecked] = useState(false);

  // ── What the customer pays ──
  const items = lines.map((line) => ({
    priceCents: line.product.priceCents,
    quantity: line.quantity,
  }));
  let discount: Discount | null = null;
  let discountError: TranslationKey | null = null;
  if (discountText.trim()) {
    const typed = discountType === 'percent' ? parseRate(discountText) : parseMoney(discountText);
    if (typed === null) {
      discountError = parseMoney(discountText) === null ? 'errDiscount' : 'errDiscountTooBig';
    } else {
      discount = discountType === 'percent' ? { type: 'percent', rate: typed } : { type: 'amount', cents: typed };
    }
  }
  let totals: SaleTotals | null = null;
  let totalsError: TranslationKey | null = null;
  try {
    totals = calculateSale(items, discount, tax);
  } catch (e) {
    if (!(e instanceof ShopError)) throw e;
    if (e.key === 'errDiscountTooBig') discountError = e.key;
    else totalsError = e.key;
  }
  const total = discountError ? null : totals;

  // ── How it is paid ──
  const received = !total ? null : cashText.trim() ? parseMoney(cashText) : total.totalCents;
  const enoughCash = total && received !== null && received >= total.totalCents;
  const code = readMpesaCode(codeText);

  const handleSave = () => {
    setChecked(true);
    if (!total || !method) return;
    if (method === 'cash' ? !enoughCash : !code) return;
    const payment: Payment =
      method === 'cash' ? { method, receivedCents: received! } : { method, code: code! };
    save(async () => onSold(await sell(discount, payment, total.totalCents)));
  };

  return (
    <>
      <View style={styles.amountCard}>
        <Text style={styles.amountLabel}>{t('amountDue')}</Text>
        <Text style={styles.amountValue}>{total ? formatMoney(total.totalCents) : '–'}</Text>
      </View>
      {totalsError ? <Message text={t(totalsError)} /> : null}

      {/* Items */}
      {lines.map((line) => (
        <View key={line.productId} style={styles.row}>
          <Text style={styles.rowLabel}>
            {line.quantity} × {line.product.name}
          </Text>
          <Text style={styles.rowValue}>{formatMoney(line.lineCents)}</Text>
        </View>
      ))}

      {/* Discount */}
      {mayDiscount ? (
        <View style={styles.discount}>
          <TextInput
            label={t('discount')}
            hint={t('discountHint')}
            placeholder="0"
            value={discountText}
            onChangeText={setDiscountText}
            keyboardType="decimal-pad"
            error={discountError ? t(discountError) : undefined}
            right={
              <View style={styles.discountType}>
                <Choice
                  label={t('discount')}
                  options={[
                    { value: 'amount', label: 'KSh' },
                    { value: 'percent', label: '%' },
                  ]}
                  value={discountType}
                  onChange={setDiscountType}
                />
              </View>
            }
          />
        </View>
      ) : (
        <View style={styles.space} />
      )}

      {total ? (
        <View style={styles.summary}>
          <SummaryRow label={t('subtotal')} cents={total.subtotalCents} />
          {total.discountCents > 0 ? (
            <SummaryRow label={t('discount')} cents={-total.discountCents} />
          ) : null}
          {tax.mode !== 'none' ? (
            <SummaryRow
              label={t(tax.mode === 'added' ? 'taxAdded' : 'taxIncluded', {
                rate: formatRate(tax.rate),
              })}
              cents={total.taxCents}
            />
          ) : null}
          <SummaryRow label={t('total')} cents={total.totalCents} strong />
        </View>
      ) : null}

      {/* Payment method */}
      <Text style={styles.title}>{t('paymentMethod')}</Text>
      <Choice
        label={t('paymentMethod')}
        options={[
          { value: 'cash', label: `💵  ${t('cash')}` },
          { value: 'mpesa', label: '📱  M-Pesa' },
        ]}
        value={method}
        onChange={setMethod}
      />
      <View style={styles.space} />
      {method === 'cash' && total ? (
        <>
          <TextInput
            label={t('cashReceived')}
            hint={t('cashHint')}
            placeholder={moneyToText(total.totalCents)}
            value={cashText}
            onChangeText={setCashText}
            keyboardType="decimal-pad"
            error={
              checked && !enoughCash
                ? t('errCashTooLow', { total: formatMoney(total.totalCents) })
                : undefined
            }
          />
          <View style={styles.notes}>
            {suggestCash(total.totalCents).map((amount) => (
              <Pressable
                key={amount}
                style={styles.note}
                onPress={() => setCashText(moneyToText(amount))}
                accessibilityRole="button"
              >
                <Text style={styles.noteText}>{formatMoney(amount)}</Text>
              </Pressable>
            ))}
          </View>
          {enoughCash ? (
            <View style={styles.change}>
              <Text style={styles.changeText}>{t('change')}</Text>
              <Text style={styles.changeText}>{formatMoney(received - total.totalCents)}</Text>
            </View>
          ) : null}
        </>
      ) : null}
      {method === 'mpesa' ? (
        <TextInput
          label={t('mpesaCode')}
          hint={t('mpesaHint')}
          value={codeText}
          onChangeText={setCodeText}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={14}
          error={checked && !code ? t('errMpesaCode') : undefined}
        />
      ) : null}

      {error ? <Message text={error} /> : null}
      <View style={styles.space} />
      <Button
        title={saving ? t('saving') : method ? t('saveSale') : t('chooseMethod')}
        size="large"
        onPress={handleSave}
        disabled={saving || !method || !total}
      />
    </>
  );
}

function SummaryRow({ label, cents, strong }: { label: string; cents: number; strong?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.strong]}>{formatMoney(cents)}</Text>
    </View>
  );
}

function SaleDone({ sale, onClose }: { sale: SavedSale; onClose: () => void }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const router = useRouter();
  const { payment } = sale;
  return (
    <View style={styles.done}>
      <Text style={styles.doneIcon}>✅</Text>
      <Text style={styles.doneTitle} accessibilityRole="header">
        {t('saleSaved', { sale: sale.id })}
      </Text>
      <Text style={styles.doneText}>
        {t('total')}: {formatMoney(sale.totalCents)}
      </Text>
      <Text style={styles.doneText}>
        {payment.method === 'cash'
          ? t('paidCash', { amount: formatMoney(payment.receivedCents) })
          : t('paidMpesa', { code: payment.code })}
      </Text>
      {payment.method === 'cash' ? (
        <View style={styles.doneChange}>
          <Text style={styles.doneText}>{t('change')}</Text>
          <Text style={styles.doneAmount}>{formatMoney(sale.changeCents)}</Text>
        </View>
      ) : null}
      <Button title={t('done')} size="large" onPress={onClose} />
      <Button
        title={t('showReceipt')}
        variant="secondary"
        size="large"
        onPress={() => router.replace({ pathname: '/sale', params: { id: sale.id } })}
      />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  amountCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    backgroundColor: theme.highlightSoft,
  },
  amountLabel: { fontSize: 14, color: theme.textSecondary, fontWeight: '500', marginBottom: 6 },
  amountValue: { fontSize: 34, fontWeight: '800', color: theme.text },

  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  rowLabel: { flex: 1, fontSize: 15, color: theme.textSecondary },
  rowValue: { fontSize: 15, fontWeight: '600', color: theme.text },
  strong: { fontSize: 17, fontWeight: '800', color: theme.text },
  summary: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  discount: { marginTop: 16 },
  discountType: { width: 120 },
  title: { fontSize: 16, fontWeight: '700', color: theme.text, marginTop: 24, marginBottom: 12 },
  space: { height: 16 },
  notes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  note: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.border,
  },
  noteText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  change: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    backgroundColor: theme.positiveSoft,
  },
  changeText: { fontSize: 17, fontWeight: '700', color: theme.positive },

  done: { backgroundColor: theme.positiveSoft, borderRadius: 20, padding: 24, gap: 10 },
  doneIcon: { fontSize: 40, textAlign: 'center' },
  doneTitle: { fontSize: 20, fontWeight: '800', color: theme.positive, textAlign: 'center' },
  doneText: { fontSize: 16, color: theme.positive, textAlign: 'center' },
  doneChange: { marginVertical: 10 },
  doneAmount: { fontSize: 32, fontWeight: '800', color: theme.positive, textAlign: 'center' },
}));
