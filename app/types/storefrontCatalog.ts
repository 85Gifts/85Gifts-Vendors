import type { Pagination } from '@/app/types/apiAccess'
import type { CatalogAvailability, CatalogProduct } from '@/app/types/catalog'

export type CatalogListingStatus =
  | 'live'
  | 'sold_out'
  | 'needs_repricing'
  | 'hidden'
  | 'removed'

export interface VendorCatalogListingVariant {
  key: string
  sku?: string
  size?: string
  color?: string
  wholesalePrice: number
  sellingPrice: number
  margin: number
}

export interface VendorCatalogListing {
  catalogProductId: string
  status: CatalogListingStatus
  isVisible: boolean
  sellingPrice: number
  wholesalePrice: number | null
  margin: number | null
  currency: 'NGN'
  product: {
    name: string
    images: string[]
    category: { id: string; name: string } | null
    availability: CatalogAvailability
  } | null
  variants: VendorCatalogListingVariant[]
  createdAt: string
  updatedAt: string
}

export type CatalogListingSummary = Record<CatalogListingStatus, number>

export interface CatalogItemList {
  items: VendorCatalogListing[]
  summary: CatalogListingSummary
  pagination: Pagination
}

export interface CatalogBrowseListing {
  added: true
  status: CatalogListingStatus
  isVisible: boolean
  sellingPrice: number
  margin: number | null
}

export type StorefrontCatalogProduct = CatalogProduct & {
  listing: { added: false } | CatalogBrowseListing
}

export interface StorefrontCatalogBrowse {
  products: StorefrontCatalogProduct[]
  pagination: Pagination
}

export interface CatalogVariantPriceInput {
  sku?: string
  size?: string
  color?: string
  sellingPrice: number
}

export interface CatalogAddItemInput {
  catalogProductId: string
  sellingPrice?: number
  markupPercent?: number
  variantPrices?: CatalogVariantPriceInput[]
  isVisible?: boolean
}

export interface CatalogAddRejection {
  catalogProductId: string
  code: string
  message: string
}

export interface CatalogAddResult {
  added: string[]
  updated: string[]
  rejected: CatalogAddRejection[]
}

export interface CatalogItemPatch {
  sellingPrice?: number
  markupPercent?: number
  variantPrices?: CatalogVariantPriceInput[]
  isVisible?: boolean
}
