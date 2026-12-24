import { requestJson } from '@/lib/apiErrors'
import type {
  CatalogBrowseQuery,
  CatalogCategory,
  CatalogListResponse,
  CatalogProduct,
} from '@/app/types/catalog'

function buildQuery(params: CatalogBrowseQuery): string {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  })
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

const BASE = '/api/catalog'

/** Logged-in vendor browse of the published catalog. No API key is involved. */
export const vendorCatalogApi = {
  list: (query: CatalogBrowseQuery = {}): Promise<CatalogListResponse> =>
    requestJson<CatalogListResponse>(`${BASE}${buildQuery(query)}`),

  categories: async (): Promise<CatalogCategory[]> => {
    const data = await requestJson<{ categories: CatalogCategory[] }>(
      `${BASE}/categories`
    )
    return data.categories ?? []
  },

  get: async (id: string): Promise<CatalogProduct> => {
    const data = await requestJson<{ product: CatalogProduct }>(
      `${BASE}/${encodeURIComponent(id)}`
    )
    return data.product
  },
}
