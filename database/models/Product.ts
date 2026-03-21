import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Product extends Model {
  static table = 'products';

  @field('name') name: string;
  @field('price') price: number;
  @field('stock_quantity') stockQuantity: number;
  @field('category') category: string;
  @readonly @date('created_at') createdAt: Date;
  @date('updated_at') updatedAt: Date;
}
