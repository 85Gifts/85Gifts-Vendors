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

function writeSummary(storage: Storage | undefined, raw: string) {
  if (!storage) return
  try {
    storage.setItem(STORAGE_KEY, raw)
  } catch {
    // Continue with the other storage or the URL reference.
  }
}

function readRaw(storage: Storage | undefined): string | null {
  if (!storage) return null
  try {
    return storage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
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
  const raw = JSON.stringify(summary)
  if (typeof window === 'undefined') return
  writeSummary(window.sessionStorage, raw)
  writeSummary(window.localStorage, raw)
}

function parseSummary(raw: string | null): SavedCheckout | null {
  if (!raw) return null
  try {
    const saved = JSON.parse(raw) as SavedCheckout
    if (!saved || !Array.isArray(saved.orders) || saved.orders.length === 0) {
      return null
    }
    return saved
  } catch {
    return null
  }
}

function matchesReference(saved: SavedCheckout, reference: string): boolean {
  return (
    saved.orderReference === reference ||
    saved.paymentReference === reference ||
    saved.checkoutReference === reference ||
    saved.orders.some((order) => order.orderReference === reference)
  )
}

export function readCheckoutSummary(reference?: string): SavedCheckout | null {
  if (typeof window === 'undefined') return null
  for (const storage of [window.sessionStorage, window.localStorage]) {
    const saved = parseSummary(readRaw(storage))
    if (!saved) continue
    if (!reference || matchesReference(saved, reference)) return saved
  }
  return null
}
