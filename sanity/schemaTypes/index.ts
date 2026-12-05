import { type SchemaTypeDefinition } from 'sanity'
// استيراد الملفين
import product from './product'
import category from './category'
// === إضافة مخطط الستوري ===
import { storyType } from './story'

export const schema: { types: SchemaTypeDefinition[] } = {
  // دمج الملفات في القائمة
  types: [product, category, storyType],
}