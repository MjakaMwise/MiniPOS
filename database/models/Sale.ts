import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, children } from '@nozbe/watermelondb/decorators';

export default class Sale extends Model {
  static table = 'sales';
  static associations = {
    sale_items: { type: 'has_many' as const, foreignKey: 'sale_id' },
  };

  @field('total_amount') totalAmount: number;
  @field('tax_amount') taxAmount: number;
  @field('item_count') itemCount: number;
  @readonly @date('created_at') createdAt: Date;

  @children('sale_items') saleItems: any;
}
