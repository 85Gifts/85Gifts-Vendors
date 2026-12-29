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

/** Markup percentage implied by a selling price and its wholesale cost. */
export function markupPercent(
  sellingPrice?: number | null,
  wholesalePrice?: number | null
): number | null {
  if (
    sellingPrice == null ||
    wholesalePrice == null ||
    !Number.isFinite(sellingPrice) ||
    !Number.isFinite(wholesalePrice) ||
    wholesalePrice <= 0
  ) {
    return null
  }
  return ((sellingPrice - wholesalePrice) / wholesalePrice) * 100
}

export function formatMarkupPercent(
  sellingPrice?: number | null,
  wholesalePrice?: number | null
): string | null {
  const percent = markupPercent(sellingPrice, wholesalePrice)
  if (percent == null) return null
  const rounded = Math.round(percent * 10) / 10
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`
}

export function sellingPriceAtMarkup(wholesalePrice: number, percent: number): number {
  return Math.ceil(wholesalePrice * (1 + percent / 100))
}

/** Selling price preview for applying a markup to a catalog product and its variants. */
export function sellingPriceLabelAtMarkup(
  product: CatalogProduct,
  markup: number
): string | null {
  const prices: number[] = []
  if (
    typeof product.wholesalePrice === 'number' &&
    Number.isFinite(product.wholesalePrice) &&
    product.wholesalePrice > 0
  ) {
    prices.push(sellingPriceAtMarkup(product.wholesalePrice, markup))
  }
  for (const variant of product.variants ?? []) {
    if (
      typeof variant.wholesalePrice === 'number' &&
      Number.isFinite(variant.wholesalePrice) &&
      variant.wholesalePrice > 0
    ) {
      prices.push(sellingPriceAtMarkup(variant.wholesalePrice, markup))
    }
  }
  if (prices.length === 0) return null
  const lowest = Math.min(...prices)
  const highest = Math.max(...prices)
  return lowest === highest ? formatNaira(lowest) : `From ${formatNaira(lowest)}`
}
