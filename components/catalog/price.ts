import { formatNaira } from '@/lib/currency'
import type { CatalogProduct } from '@/app/types/catalog'

/**
 * Wholesale label. Products whose variants are priced differently show
 * "From ₦X" using the lowest variant price.
 */
export function wholesalePriceLabel(product: CatalogProduct): string {
  const prices = product.variants
    .map((variant) => variant.wholesalePrice)
    .filter((price) => typeof price === 'number' && Number.isFinite(price))

  if (prices.length > 1) {
    const lowest = Math.min(...prices)
    const highest = Math.max(...prices)
    if (lowest !== highest) return `From ${formatNaira(lowest)}`
  }

  return formatNaira(product.wholesalePrice)
}
