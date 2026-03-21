import { Model } from '@nozbe/watermelondb';
import { field, relation } from '@nozbe/watermelondb/decorators';
import Sale from './Sale';

export default class SaleItem extends Model {
  static table = 'sale_items';
  static associations = {
    sales: { type: 'belongs_to' as const, key: 'sale_id' },
  };

  @field('sale_id') saleId: string;
  @field('product_id') productId: string;
  @field('product_name') productName: string;
  @field('quantity') quantity: number;
  @field('unit_price') unitPrice: number;
  @field('line_total') lineTotal: number;

  @relation('sales', 'sale_id') sale: Sale;
}
