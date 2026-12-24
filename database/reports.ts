import type { SqlDatabase } from './client.ts';

export interface Report {
  saleCount: number;
  /** What customers paid */
  soldCents: number;
  discountCents: number;
  taxCents: number;
  /** What the sold goods had cost the shop */
  costCents: number;
  /** Sold, without tax, minus the cost of the goods. Rent, wages and the like are not in it. */
  profitCents: number;
  /** Pieces sold without a known cost: they make the profit look too high */
  piecesWithoutCost: number;
  cashCents: number;
  mpesaCents: number;
  cancelledCount: number;
  cancelledCents: number;
  /** Paid to suppliers */
  spentCents: number;
  days: { start: number; saleCount: number; soldCents: number; profitCents: number }[];
  products: { name: string; quantity: number; soldCents: number }[];
  staff: { name: string; saleCount: number; soldCents: number; cashCents: number }[];
}

export type ReportPeriod = 'day' | 'month';

/** The day or month that `time` is in, moved by `steps`, on the clock of this device. */
export function periodOf(kind: ReportPeriod, time: number, steps = 0): { start: number; end: number } {
  const d = new Date(time);
  const at = (step: number) =>
    kind === 'day'
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + step)
      : new Date(d.getFullYear(), d.getMonth() + step, 1);
  return { start: at(steps).getTime(), end: at(steps + 1).getTime() };
}

/** Everything about the sales from `start` up to `end`. Cancelled sales count nowhere but in their own line. */
export async function readReport(db: SqlDatabase, start: number, end: number): Promise<Report> {
  const period = [start, end];
  const IN_PERIOD = 'sales.created_at >= ? AND sales.created_at < ? AND sales.cancelled_at IS NULL';

  // One row for each sale. The days are made here, because the browser's SQLite has no local time
  const sales = await db.getAllAsync<{
    createdAt: number;
    staffName: string;
    method: string;
    totalCents: number;
    discountCents: number;
    taxCents: number;
    costCents: number;
    unknown: number;
  }>(
    `SELECT sales.created_at AS createdAt, staff_name AS staffName, payment_method AS method,
       total_cents AS totalCents, discount_cents AS discountCents, tax_cents AS taxCents,
       COALESCE(SUM(quantity * unit_cost_cents), 0) AS costCents,
       COALESCE(SUM(CASE WHEN unit_cost_cents IS NULL THEN quantity END), 0) AS unknown
     FROM sales JOIN sale_items ON sale_items.sale_id = sales.id
     WHERE ${IN_PERIOD} GROUP BY sales.id ORDER BY sales.created_at`,
    period
  );
  const products = await db.getAllAsync<Report['products'][number]>(
    `SELECT product_name AS name, SUM(quantity) AS quantity, SUM(line_total_cents) AS soldCents
     FROM sales JOIN sale_items ON sale_items.sale_id = sales.id
     WHERE ${IN_PERIOD} GROUP BY COALESCE(product_id, product_name)
     ORDER BY soldCents DESC, name LIMIT 10`,
    period
  );
  const cancelled = await db.getFirstAsync<{ count: number; cents: number }>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total_cents), 0) AS cents
     FROM sales WHERE created_at >= ? AND created_at < ? AND cancelled_at IS NOT NULL`,
    period
  );
  const spent = await db.getFirstAsync<{ cents: number }>(
    `SELECT COALESCE(SUM(total_cents), 0) AS cents
     FROM purchases WHERE created_at >= ? AND created_at < ? AND cancelled_at IS NULL`,
    period
  );

  const report: Report = {
    saleCount: sales.length,
    soldCents: 0,
    discountCents: 0,
    taxCents: 0,
    costCents: 0,
    profitCents: 0,
    piecesWithoutCost: 0,
    cashCents: 0,
    mpesaCents: 0,
    cancelledCount: cancelled?.count ?? 0,
    cancelledCents: cancelled?.cents ?? 0,
    spentCents: spent?.cents ?? 0,
    days: [],
    products,
    staff: [],
  };
  for (const sale of sales) {
    const profit = sale.totalCents - sale.taxCents - sale.costCents;
    const cash = sale.method === 'cash' ? sale.totalCents : 0;
    report.soldCents += sale.totalCents;
    report.discountCents += sale.discountCents;
    report.taxCents += sale.taxCents;
    report.costCents += sale.costCents;
    report.profitCents += profit;
    report.piecesWithoutCost += sale.unknown;
    report.cashCents += cash;
    report.mpesaCents += sale.totalCents - cash;

    const dayStart = periodOf('day', sale.createdAt).start;
    let day = report.days.find((d) => d.start === dayStart);
    if (!day) report.days.push((day = { start: dayStart, saleCount: 0, soldCents: 0, profitCents: 0 }));
    day.saleCount += 1;
    day.soldCents += sale.totalCents;
    day.profitCents += profit;

    let person = report.staff.find((p) => p.name === sale.staffName);
    if (!person) {
      report.staff.push((person = { name: sale.staffName, saleCount: 0, soldCents: 0, cashCents: 0 }));
    }
    person.saleCount += 1;
    person.soldCents += sale.totalCents;
    person.cashCents += cash;
  }
  return report;
}
