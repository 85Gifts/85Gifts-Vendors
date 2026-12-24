export type PublicStorefrontLayout = 'grid' | 'list'

export interface PublicStorefrontDisplaySettings {
  banner?: string
  theme?: string
  layout?: PublicStorefrontLayout
}

export interface PublicStorefrontVendor {
  businessName?: string
  name?: string
}

export type PublicProductSource = 'own' | 'catalog'
export type PublicProductAvailability = 'available' | 'unavailable'

export interface PublicStorefrontVariant {
  size?: string
  color?: string
  /** Stable id for catalog variants. */
  key?: string
  price: number
  /** Present on the vendor's own variants. Catalog variants use `availability`. */
  stock?: number
  sku?: string
  images?: string[]
  availability?: PublicProductAvailability
}

export interface PublicStorefrontProduct {
  id: string
  name: string
  description?: string
  category?: string
  source?: PublicProductSource
  price?: number
  /** Present on the vendor's own products. Catalog products use `availability`. */
  stock?: number
  availability?: PublicProductAvailability
  images?: string[]
  variants?: PublicStorefrontVariant[]
  [key: string]: unknown
}

export interface PublicStorefrontPagination {
  page: number
  limit: number
  total: number
  pages: number
}

export interface PublicStorefront {
  vendorId: string
  name: string
  slug: string
  description?: string
  displaySettings?: PublicStorefrontDisplaySettings
  publishedAt?: string
  productCount: number
  vendor?: PublicStorefrontVendor
  products?: PublicStorefrontProduct[]
  productsPagination?: PublicStorefrontPagination
}

export type PublicStorefrontListItem = Omit<
  PublicStorefront,
  'products' | 'productsPagination'
>

export interface PublicStorefrontListResult {
  storefronts: PublicStorefrontListItem[]
  pagination: PublicStorefrontPagination
}

export interface PublicStorefrontDetailResult {
  storefront: PublicStorefront
  pagination: PublicStorefrontPagination
}

export interface StorefrontOrderCustomer {
  name: string
  email: string
  phone?: string
}

export interface StorefrontOrderAddress {
  line1: string
  line2?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
}

export interface StorefrontOrderItem {
  productId: string
  quantity: number
  /** `own` is the vendor's product. `catalog` is shipped by the platform. */
  source?: PublicProductSource
  variantSku?: string
  /** Catalog variants: the variant `key` from the storefront. */
  variantKey?: string
}

export interface StorefrontOrderInput {
  customer: StorefrontOrderCustomer
  deliveryAddress?: StorefrontOrderAddress
  items: StorefrontOrderItem[]
  callbackUrl?: string
}

export type StorefrontFulfilledBy = 'vendor' | 'platform'

export interface StorefrontCheckoutOrder {
  orderReference: string
  fulfilledBy: StorefrontFulfilledBy
  totalAmount: number
  paymentStatus?: string
  fulfillmentStatus?: string
  itemCount?: number
}

export interface StorefrontOrderResult {
  message?: string
  orderReference: string
  checkoutReference?: string
  storefrontName: string
  totalAmount: number
  paymentUrl?: string
  accessCode?: string
  reference?: string
  paymentStatus?: string
  fulfillmentStatus?: string
  paidAt?: string
  orders: StorefrontCheckoutOrder[]
}
