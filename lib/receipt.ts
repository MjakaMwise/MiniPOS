import type { TranslationKey, TranslationParams } from '../constants/i18n.ts';
import type { SaleWithItems } from '../database/sales.ts';
import { formatMoney, formatRate } from './money.ts';

export interface ReceiptShop {
  shopName: string;
  shopAddress: string;
  shopPhone: string;
}

export interface Receipt {
  shop: string[];
  number: string;
  /** Set when the sale was cancelled: the date and the reason */
  cancelled: string | null;
  items: { name: string; count: string; amount: string }[];
  totals: { label: string; amount: string; strong?: boolean }[];
  payment: { label: string; amount: string }[];
  /** Date and who sold it */
  about: string[];
  thanks: string;
}

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** What stands on the receipt. The screen, the message and the printed page all show this. */
export function makeReceipt(
  { sale, items }: SaleWithItems,
  shop: ReceiptShop,
  t: Translate,
  date: (time: number) => string
): Receipt {
  const totals: Receipt['totals'] = [];
  if (sale.discountCents > 0 || sale.taxMode === 'added') {
    totals.push({ label: t('subtotal'), amount: formatMoney(sale.subtotalCents) });
  }
  if (sale.discountCents > 0) {
    totals.push({ label: t('discount'), amount: formatMoney(-sale.discountCents) });
  }
  const tax = sale.taxMode === 'none' ? null : {
    label: t(sale.taxMode === 'added' ? 'taxAdded' : 'taxIncluded', { rate: formatRate(sale.taxRate) }),
    amount: formatMoney(sale.taxCents),
  };
  if (tax && sale.taxMode === 'added') totals.push(tax);
  totals.push({ label: t('total'), amount: formatMoney(sale.totalCents), strong: true });
  if (tax && sale.taxMode === 'included') totals.push(tax);

  const payment =
    sale.paymentMethod === 'cash'
      ? [
          { label: t('cash'), amount: formatMoney(sale.cashReceivedCents ?? sale.totalCents) },
          {
            label: t('change'),
            amount: formatMoney((sale.cashReceivedCents ?? sale.totalCents) - sale.totalCents),
          },
        ]
      : [{ label: 'M-Pesa', amount: sale.mpesaCode ?? '' }];

  return {
    shop: [shop.shopName, shop.shopAddress, shop.shopPhone].filter(Boolean),
    number: t('saleNumber', { number: sale.id }),
    cancelled:
      sale.cancelledAt === null
        ? null
        : `${t('cancelledOn', { date: date(sale.cancelledAt) })}${
            sale.cancelledBy ? ` ${t('cancelledBy', { name: sale.cancelledBy })}` : ''
          }: ${sale.cancelReason}`,
    items: items.map((item) => ({
      name: item.productName,
      count: `${item.quantity} × ${formatMoney(item.unitPriceCents)}`,
      amount: formatMoney(item.lineTotalCents),
    })),
    totals,
    payment,
    about: [
      date(sale.createdAt),
      ...(sale.staffName ? [t('servedBy', { name: sale.staffName })] : []),
    ],
    thanks: t('thanks'),
  };
}

/** For WhatsApp, SMS or email. */
export function receiptText(receipt: Receipt): string {
  return [
    ...receipt.shop,
    '',
    receipt.number,
    ...receipt.about,
    ...(receipt.cancelled ? ['', receipt.cancelled.toUpperCase()] : []),
    '',
    ...receipt.items.map((item) => `${item.name}\n  ${item.count} = ${item.amount}`),
    '',
    ...receipt.totals.map((row) => `${row.label}: ${row.amount}`),
    '',
    ...receipt.payment.map((row) => `${row.label}: ${row.amount}`),
    '',
    receipt.thanks,
  ].join('\n');
}

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

/** A narrow page: it fits a receipt printer of 58 or 80 mm, and stands at the top of an A4 page. */
export function receiptHtml(receipt: Receipt): string {
  const row = (label: string, amount: string, strong = false) =>
    `<tr${strong ? ' class="strong"' : ''}><td>${escape(label)}</td><td>${escape(amount)}</td></tr>`;
  const [name, ...details] = receipt.shop;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escape(receipt.number)}</title><style>
@page { margin: 3mm; }
body { margin: 0; max-width: 72mm; font: 12px/1.45 sans-serif; color: #000; }
h1 { font-size: 16px; margin: 0; }
p { margin: 0; overflow-wrap: anywhere; }
header, footer { text-align: center; margin: 8px 0; }
table { width: 100%; border-collapse: collapse; border-top: 1px dashed #000; margin-top: 6px; padding-top: 4px; }
td { padding: 2px 0; vertical-align: top; overflow-wrap: anywhere; }
td + td { text-align: right; white-space: nowrap; padding-left: 8px; }
.strong { font-size: 15px; font-weight: bold; }
.cancelled { border: 2px solid #000; padding: 4px; margin: 6px 0; font-weight: bold; }
</style></head><body>
<header><h1>${escape(name ?? '')}</h1>${details.map((line) => `<p>${escape(line)}</p>`).join('')}</header>
<p><b>${escape(receipt.number)}</b></p>
${receipt.about.map((line) => `<p>${escape(line)}</p>`).join('')}
${receipt.cancelled ? `<p class="cancelled">${escape(receipt.cancelled)}</p>` : ''}
<table>${receipt.items
    .map((item) => `<tr><td>${escape(item.name)}<br>${escape(item.count)}</td><td>${escape(item.amount)}</td></tr>`)
    .join('')}</table>
<table>${receipt.totals.map((r) => row(r.label, r.amount, r.strong)).join('')}</table>
<table>${receipt.payment.map((r) => row(r.label, r.amount)).join('')}</table>
<footer>${escape(receipt.thanks)}</footer>
</body></html>`;
}
