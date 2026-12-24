export type VendorOrderPaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'

export type VendorOrderFulfillmentStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export type VendorOrderFulfilledBy = 'vendor' | 'platform'

export type VendorOrderChannel = 'storefront' | 'api'

export interface VendorOrderItem {
  source?: 'own' | 'catalog'
  productId?: string
  catalogProductId?: string
  variantKey?: string
  wholesaleUnitPrice?: number
  inventoryId?: string
  name: string
  variantSku?: string
  variantLabel?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  image?: string
}

export interface VendorOrderAddress {
  line1?: string
  line2?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
}

export interface VendorOrderEarnings {
  grossAmount: number
  feeCharged: number
  netCredited: number
  vendorTransactionRef?: string
}

export interface VendorOrder {
  _id: string
  orderReference: string
  checkoutReference?: string
  /** Absent on API orders. */
  storefrontId?: string
  storefrontSlug?: string
  storefrontName?: string
  /** Missing on older orders. Treat as storefront. */
  channel?: VendorOrderChannel
  /** The integrator's own reference on API orders. */
  externalReference?: string
  vendorId: string
  customer: { name: string; email: string; phone?: string }
  deliveryAddress?: VendorOrderAddress
  items: VendorOrderItem[]
  subtotal: number
  totalAmount: number
  paymentStatus: VendorOrderPaymentStatus
  /** `wallet` for API orders. */
  paymentMethod?: 'paystack' | 'wallet'
  walletPayment?: {
    amount: number
    transactionRef: string
    refundTransactionRef?: string
  }
  paidAt?: string
  cancelledAt?: string
  refundedAt?: string
  fulfillmentStatus: VendorOrderFulfillmentStatus
  /** Missing on older orders. Treat as vendor. */
  fulfilledBy?: VendorOrderFulfilledBy
  catalogEconomics?: {
    wholesaleTotal: number
    vendorMargin: number
  }
  earningsCredited?: boolean
  earnings?: VendorOrderEarnings
  createdAt: string
  updatedAt: string
}

export interface VendorOrdersPage {
  orders: VendorOrder[]
  pagination: { page: number; limit: number; total: number; pages: number }
}

export function orderShipper(order: { fulfilledBy?: string }): VendorOrderFulfilledBy {
  return order.fulfilledBy === 'platform' ? 'platform' : 'vendor'
}

export function isApiOrder(order: { channel?: string }): boolean {
  return order.channel === 'api'
}

export function orderSourceLabel(order: {
  channel?: string
  storefrontName?: string
}): string {
  return isApiOrder(order) ? 'API' : order.storefrontName || '—'
}
