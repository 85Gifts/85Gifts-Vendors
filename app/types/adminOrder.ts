export type OrderPaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'

export type OrderFulfillmentStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export type ShipmentRecordStatus =
  | 'draft'
  | 'submitted'
  | 'created'
  | 'failed'
  | 'cancelled'

export type CanonicalShipmentStatus =
  | 'quoted'
  | 'created'
  | 'pickup_pending'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed'
  | 'returned'

export type LogisticsProviderId = 'fez'

export type FulfilledBy = 'vendor' | 'platform'

export type OrderChannel = 'storefront' | 'api'

export interface CatalogEconomics {
  wholesaleTotal: number
  vendorMargin: number
}

export interface OrderEarnings {
  grossAmount?: number
  netCredited?: number
}

export interface ShipmentContactSnapshot {
  state: string
  address: string
  name: string
  phone: string
  email?: string
  city?: string
}

export interface OrderItemSnapshot {
  productId: string
  inventoryId?: string
  name: string
  variantSku?: string
  variantLabel?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  image?: string
}

export interface OrderDeliveryAddress {
  line1?: string
  line2?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
}

export interface AdminOrder {
  _id: string
  orderReference: string
  /** Absent on API orders. */
  storefrontId?: string
  storefrontSlug?: string
  storefrontName?: string
  /** Missing on older orders. Treat as storefront. */
  channel?: OrderChannel
  /** The integrator's reference on API orders. */
  externalReference?: string
  paymentMethod?: 'paystack' | 'wallet'
  vendorId: string
  customer: {
    name: string
    email: string
    phone?: string
  }
  deliveryAddress?: OrderDeliveryAddress
  items: OrderItemSnapshot[]
  subtotal: number
  totalAmount: number
  paymentStatus: OrderPaymentStatus
  fulfillmentStatus: OrderFulfillmentStatus
  /** Missing on orders created before catalog checkout. Treat as vendor. */
  fulfilledBy?: FulfilledBy
  checkoutReference?: string
  catalogEconomics?: CatalogEconomics
  earningsCredited?: boolean
  earnings?: OrderEarnings
  activeShipmentId?: string
  paidAt?: string
  createdAt: string
  updatedAt: string
}

export interface LatestShipmentSummary {
  _id: string
  status: ShipmentRecordStatus
  externalId?: string
  canonicalStatus?: CanonicalShipmentStatus
  attemptNumber: number
  lastError?: string
  dispatchedAt?: string
}

export interface AdminOrderListItem extends AdminOrder {
  needsLogistics: boolean
  canDispatch: boolean
  latestShipment?: LatestShipmentSummary
}

export interface LogisticsPrefill {
  provider?: LogisticsProviderId
  pickup: ShipmentContactSnapshot
  dropoff: ShipmentContactSnapshot
  weightKg: number
  declaredValue: number
  itemDescription: string
  additionalDetails?: string
  fragile?: boolean
}

export interface DispatchLogisticsBody {
  provider?: 'fez'
  pickup: ShipmentContactSnapshot
  dropoff: ShipmentContactSnapshot
  weightKg: number
  declaredValue: number
  itemDescription: string
  additionalDetails?: string
  fragile?: boolean
}

export interface Shipment extends LogisticsPrefill {
  _id: string
  orderId: string
  orderReference: string
  vendorId: string
  provider: LogisticsProviderId
  status: ShipmentRecordStatus
  externalId?: string
  canonicalStatus?: CanonicalShipmentStatus
  uniqueId: string
  attemptNumber: number
  subsidized: boolean
  dispatchedBy?: string
  dispatchedAt?: string
  lastError?: string
  createdAt: string
  updatedAt: string
}

export interface AdminOrderDetail {
  order: AdminOrder
  logisticsPrefill: LogisticsPrefill
  latestShipment: LatestShipmentSummary | null
  needsLogistics: boolean
  canDispatch: boolean
}

export interface LogisticsTrackHistoryEntry {
  status: string
  at: string
  description?: string
}

export interface LogisticsTrackOrder {
  orderNo?: string
  recipientName?: string
  recipientAddress?: string
  recipientState?: string
  senderName?: string
  senderAddress?: string
  createdAt?: string
  timezone?: string
  proofOfDelivery?: string | null
}

export interface LogisticsTrack {
  shipmentId: string
  orderReference: string
  provider: LogisticsProviderId
  externalId: string
  status: CanonicalShipmentStatus
  providerStatus: string
  history: LogisticsTrackHistoryEntry[]
  order?: LogisticsTrackOrder
  /** Present after a platform order is synced from Fez. Vendor orders omit it. */
  fulfillmentStatus?: OrderFulfillmentStatus
  /** Set when the status sync or margin credit failed. Track again to retry. */
  syncError?: string
}

export interface DispatchLogisticsResult {
  message: string
  order: {
    _id: string
    orderReference?: string
    fulfillmentStatus?: OrderFulfillmentStatus
    activeShipmentId?: string
  }
  shipment: Shipment
}

export interface LogisticsState {
  name: string
  country?: string
}

export interface LogisticsQuote {
  provider: string
  currency: string
  amount: number
  eta?: string
}

export interface ApiFieldError {
  field: string
  message: string
}
