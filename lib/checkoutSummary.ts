import type { StorefrontOrderResult } from '@/app/types/publicStorefront'

const STORAGE_KEY = '85gifts-checkout'

export interface SavedCheckout {
  checkoutReference?: string
  orderReference: string
  paymentReference?: string
  storefrontSlug?: string
  totalAmount: number
  orders: StorefrontOrderResult['orders']
}

export function saveCheckoutSummary(
  order: StorefrontOrderResult,
  storefrontSlug?: string
) {
  const summary: SavedCheckout = {
    checkoutReference: order.checkoutReference,
    orderReference: order.orderReference,
    paymentReference: order.reference,
    storefrontSlug,
    totalAmount: order.totalAmount,
    orders: order.orders,
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(summary))
  } catch {
    // The confirmation screen can still use the order reference in the URL.
  }
}

export function readCheckoutSummary(reference?: string): SavedCheckout | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as SavedCheckout
    if (!saved || !Array.isArray(saved.orders) || saved.orders.length === 0) {
      return null
    }
    if (!reference) return saved
    const matches =
      saved.orderReference === reference ||
      saved.paymentReference === reference ||
      saved.checkoutReference === reference ||
      saved.orders.some((order) => order.orderReference === reference)
    return matches ? saved : null
  } catch {
    return null
  }
}
