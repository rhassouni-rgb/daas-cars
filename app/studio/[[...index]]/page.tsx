import { NextStudio } from 'next-sanity/studio'
import config from '../../../sanity.config'

// يجبر Next.js على بناء الصفحة بشكل ثابت وسريع دون إعادة تصيير عشوائية
export const dynamic = 'force-static'

// يصدّر إعدادات العنوان وأبعاد شاشة الهاتف (Viewport) الضرورية لـ Sanity
export { metadata, viewport } from 'next-sanity/studio'

export default function StudioPage() {
  return <NextStudio config={config} />
}