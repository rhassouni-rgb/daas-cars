import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'product',
  title: 'السيارات (Cars)',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'اسم السيارة',
      type: 'string',
      description: 'مثال: GOLF 8 R-LINE 2024',
    }),
    defineField({
      name: 'price',
      title: 'السعر الحالي (د.ج)',
      type: 'string',
      description: 'مثال: 6500000 أو 6,500,000',
    }),
    defineField({
      name: 'oldPrice',
      title: 'السعر القديم (اختياري للتخفيض)',
      type: 'string',
      description: 'مثال: 7000000',
    }),
    defineField({
      name: 'category',
      title: 'الماركة / القسم',
      type: 'reference',
      to: [{ type: 'category' }],
      description: 'اختر الماركة التي تنتمي إليها هذه السيارة',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'الصورة الرئيسية للسيارة',
      type: 'image',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'images',
      title: 'صور إضافية (المعرض)',
      type: 'array',
      of: [{ type: 'image' }],
      options: {
        layout: 'grid',
      },
    }),
    defineField({
      name: 'year',
      title: 'سنة الصنع (Year)',
      type: 'string',
      description: 'مثال: 2023 أو 2024',
    }),
    defineField({
      name: 'mileage',
      title: 'العداد (Mileage)',
      type: 'string',
      description: 'مثال: 45000 (سيتم إضافة كلمة km تلقائياً في الموقع)',
    }),
    defineField({
      name: 'fuelType',
      title: 'نوع الوقود (Fuel Type)',
      type: 'string',
      options: {
        list: [
          { title: 'بنزين', value: 'بنزين' },
          { title: 'مازوت', value: 'مازوت' },
          { title: 'غاز (GPL)', value: 'غاز' },
          { title: 'هجين (Hybrid)', value: 'هجين' },
          { title: 'كهربائي', value: 'كهربائي' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'transmission',
      title: 'علبة السرعة (Transmission)',
      type: 'string',
      options: {
        list: [
          { title: 'أوتوماتيك', value: 'أوتوماتيك' },
          { title: 'عادي (Manuelle)', value: 'عادي' },
        ],
        layout: 'radio',
      },
    }),
  ],
})