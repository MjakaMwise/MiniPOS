import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Purchase extends Model {
  static table = 'purchases';

  @field('supplier_name') supplierName: string;
  @field('total_amount') totalAmount: number;
  @field('item_count') itemCount: number;
  @field('notes') notes: string;
  @readonly @date('created_at') createdAt: Date;
}
