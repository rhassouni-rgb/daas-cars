import { type SchemaTypeDefinition } from 'sanity'
// استيراد الملفين
import product from './product'
import category from './category'
// === إضافة مخطط الستوري ===
import { storyType } from './story'
// === إضافة مخطط مشتركين الإشعارات ===
import { pushSubscriptionType } from './pushSubscription'

export const schema: { types: SchemaTypeDefinition[] } = {
  // دمج الملفات في القائمة
  types: [product, category, storyType, pushSubscriptionType],
}