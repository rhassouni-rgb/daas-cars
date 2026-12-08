import { defineField, defineType } from "sanity";

export const pushSubscriptionType = defineType({
  name: "pushSubscription",
  title: "مشتركو إشعارات التطبيق",
  type: "document",
  fields: [
    defineField({
      name: "endpoint",
      title: "رابط الجهاز (Endpoint)",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "keys",
      title: "مفاتيح التشفير",
      type: "object",
      fields: [
        defineField({ name: "p256dh", type: "string" }),
        defineField({ name: "auth", type: "string" }),
      ],
    }),
  ],
});