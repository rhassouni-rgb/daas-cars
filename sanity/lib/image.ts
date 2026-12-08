import { createImageUrlBuilder } from '@sanity/image-url'
import type { SanityImageSource } from '@sanity/image-url'

import { dataset, projectId } from '../env'

const builder = createImageUrlBuilder({ projectId, dataset })

const FALLBACK_IMAGE = '/icon-192x192.png' // تأكد أن هذا الملف موجود في مجلد public، أو غيّره لأي صورة افتراضية لديك

export const urlFor = (source: SanityImageSource) => {
  // إذا كانت الصورة فارغة أو تحتوي على _type: "image" بدون asset فعلي
  if (
    !source ||
    (typeof source === 'object' && !('asset' in source) && typeof source !== 'string') ||
    (typeof source === 'object' && 'asset' in source && !source.asset)
  ) {
    const fallbackChain = {
      width: () => fallbackChain,
      height: () => fallbackChain,
      fit: () => fallbackChain,
      format: () => fallbackChain,
      quality: () => fallbackChain,
      auto: () => fallbackChain,
      url: () => FALLBACK_IMAGE,
    }
    return fallbackChain as unknown as ReturnType<typeof builder.image>
  }

  return builder.image(source)
}