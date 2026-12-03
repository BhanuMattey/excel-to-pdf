import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'
import { SANITY_DATASET, SANITY_PROJECT_ID } from './config.js'

const builder = createImageUrlBuilder({ projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET })

export function sanityImageUrl(image: SanityImageSource, width = 1200) {
  return builder.image(image).width(width).fit('max').auto('format').quality(85).url()
}
