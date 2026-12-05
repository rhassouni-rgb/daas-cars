import { defineField, defineType } from 'sanity';

export const storyType = defineType({
  name: 'story',
  title: 'عروض الستوري (24 ساعة)',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'عنوان العرض (مثال: وصلت اليوم - سعر خاص)',
      type: 'string',
      validation: (Rule) => Rule.required().max(60),
    }),
    defineField({
      name: 'mediaType',
      title: 'نوع الوسائط',
      type: 'string',
      options: {
        list: [
          { title: 'صورة', value: 'image' },
          { title: 'فيديو قصير (MP4)', value: 'video' },
        ],
        layout: 'radio',
      },
      initialValue: 'image',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'صورة العرض',
      type: 'image',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.mediaType !== 'image',
    }),
    defineField({
      name: 'video',
      title: 'فيديو العرض',
      type: 'file',
      options: { accept: 'video/mp4,video/webm' },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'priceTag',
      title: 'سعر العرض البارز (اختياري - مثال: 380 مليون)',
      type: 'string',
    }),
    defineField({
      name: 'linkedProduct',
      title: 'ربط بسيارة من المعرض (اختياري)',
      description: 'يسمح للزبون بفتح صفحة هذه السيارة مباشرة من الستوري',
      type: 'reference',
      to: [{ type: 'product' }], // مطابق لاسم مخطط السيارات لديك
    }),
    defineField({
      name: 'createdAt',
      title: 'وقت النشر (يُضبط تلقائياً ويختفي بعد 24 ساعة)',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: {
      title: 'title',
      media: 'image',
      createdAt: 'createdAt',
    },
    prepare({ title, media, createdAt }) {
      const isExpired =
        createdAt && Date.now() - new Date(createdAt).getTime() > 24 * 60 * 60 * 1000;
      return {
        title: `${isExpired ? '🔴 [منتهي] ' : '🟢 [نشط] '}${title}`,
        media,
      };
    },
  },
});