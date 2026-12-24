import type { Pagination } from '@/app/types/apiAccess'

export type CatalogStatus = 'draft' | 'published' | 'archived'
export type CatalogAvailability = 'available' | 'unavailable'

export interface CatalogVariant {
  sku?: string
  size?: string
  color?: string
  images: string[]
  /** Always resolved: variant override, else the product price. */
  wholesalePrice: number
}

export interface CatalogProduct {
  /** Slug, e.g. "ceramic-mug-a1b2c3". */
  id: string
  name: string
  description: string
  /** null if the category was deleted. */
  category: { id: string; name: string } | null
  images: string[]
  tags: string[]
  wholesalePrice: number
  currency: 'NGN'
  availability: CatalogAvailability
  variants: CatalogVariant[]
  createdAt: string
  updatedAt: string
}

export interface AdminCatalogProduct extends CatalogProduct {
  status: CatalogStatus
  publishedAt: string | null
  createdBy: string
  updatedBy: string | null
}

export interface CatalogVariantInput {
  sku?: string
  size?: string
  color?: string
  images?: string[]
  wholesalePrice?: number
}

export interface CreateCatalogProductBody {
  name: string
  description?: string
  categoryId: string
  images?: string[]
  tags?: string[]
  variants?: CatalogVariantInput[]
  wholesalePrice: number
  currency?: 'NGN'
  availability?: CatalogAvailability
  status?: 'draft' | 'published'
}

/** `status` is changed through its own endpoint. */
export type UpdateCatalogProductBody = Partial<
  Omit<CreateCatalogProductBody, 'status'>
>

export interface AdminCatalogListQuery {
  page?: number
  limit?: number
  status?: CatalogStatus
  availability?: CatalogAvailability
  category?: string
  search?: string
}

export interface AdminCatalogList {
  products: AdminCatalogProduct[]
  pagination: Pagination
}

export type CatalogSort = 'newest' | 'price_asc' | 'price_desc' | 'name'

export interface CatalogCategory {
  id: string
  name: string
  productCount: number
}

export interface CatalogListResponse {
  products: CatalogProduct[]
  pagination: Pagination
}

/** Query for the vendor browse endpoint and the public `/v1` list. */
export interface CatalogBrowseQuery {
  q?: string
  category?: string
  tags?: string
  minPrice?: number
  maxPrice?: number
  availability?: CatalogAvailability
  sort?: CatalogSort
  page?: number
  limit?: number
}
