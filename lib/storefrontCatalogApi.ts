import type { CatalogBrowseQuery } from '@/app/types/catalog'
import type {
  CatalogAddItemInput,
  CatalogAddResult,
  CatalogItemList,
  CatalogItemPatch,
  CatalogListingStatus,
  StorefrontCatalogBrowse,
  VendorCatalogListing,
} from '@/app/types/storefrontCatalog'
import { redirectToLogin } from '@/lib/authRedirect'
import { requestJson, type JsonRequestOptions } from '@/lib/apiErrors'

function buildQuery(params: object): string {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  })
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

function request<T>(url: string, options: JsonRequestOptions = {}): Promise<T> {
  return requestJson<T>(url, { ...options, onUnauthorized: redirectToLogin })
}

export const storefrontCatalogApi = {
  browse: (
    storefrontId: string,
    query: CatalogBrowseQuery = {}
  ): Promise<StorefrontCatalogBrowse> =>
    request(
      `/api/storefronts/${encodeURIComponent(storefrontId)}/catalog${buildQuery(query)}`
    ),

  list: (
    storefrontId: string,
    query: { status?: CatalogListingStatus; page?: number; limit?: number } = {}
  ): Promise<CatalogItemList> =>
    request(
      `/api/storefronts/${encodeURIComponent(storefrontId)}/catalog-items${buildQuery(query)}`
    ),

  add: (
    storefrontId: string,
    items: CatalogAddItemInput[]
  ): Promise<CatalogAddResult> =>
    request(`/api/storefronts/${encodeURIComponent(storefrontId)}/catalog-items`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  update: (
    storefrontId: string,
    catalogProductId: string,
    patch: CatalogItemPatch
  ): Promise<VendorCatalogListing> =>
    requestJson<{ item: VendorCatalogListing }>(
      `/api/storefronts/${encodeURIComponent(storefrontId)}/catalog-items/${encodeURIComponent(catalogProductId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
        onUnauthorized: redirectToLogin,
      }
    ).then((data) => data.item),

  remove: (storefrontId: string, catalogProductId: string): Promise<void> =>
    request(
      `/api/storefronts/${encodeURIComponent(storefrontId)}/catalog-items/${encodeURIComponent(catalogProductId)}`,
      { method: 'DELETE' }
    ),
}
