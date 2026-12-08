import { requestJson } from '@/lib/apiErrors'
import type {
  AdminApiApplication,
  AdminApplicationListQuery,
  ApplicationStatus,
  Pagination,
} from '@/app/types/apiAccess'
import type {
  AdminCatalogList,
  AdminCatalogListQuery,
  AdminCatalogProduct,
  CatalogStatus,
  CreateCatalogProductBody,
  UpdateCatalogProductBody,
} from '@/app/types/catalog'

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

const CATALOG = '/api/admin/catalog'
const APPLICATIONS = '/api/admin/api-access/applications'

export const adminCatalogApi = {
  list: (query: AdminCatalogListQuery = {}): Promise<AdminCatalogList> =>
    requestJson<AdminCatalogList>(`${CATALOG}${buildQuery(query)}`),

  get: async (slug: string): Promise<AdminCatalogProduct> => {
    const data = await requestJson<{ product: AdminCatalogProduct }>(
      `${CATALOG}/${encodeURIComponent(slug)}`
    )
    return data.product
  },

  create: async (body: CreateCatalogProductBody): Promise<AdminCatalogProduct> => {
    const data = await requestJson<{ product: AdminCatalogProduct }>(CATALOG, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return data.product
  },

  update: async (
    slug: string,
    body: UpdateCatalogProductBody
  ): Promise<AdminCatalogProduct> => {
    const data = await requestJson<{ product: AdminCatalogProduct }>(
      `${CATALOG}/${encodeURIComponent(slug)}`,
      { method: 'PUT', body: JSON.stringify(body) }
    )
    return data.product
  },

  setStatus: async (
    slug: string,
    status: CatalogStatus
  ): Promise<AdminCatalogProduct> => {
    const data = await requestJson<{ product: AdminCatalogProduct }>(
      `${CATALOG}/${encodeURIComponent(slug)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    )
    return data.product
  },

  listApplications: (
    query: AdminApplicationListQuery = {}
  ): Promise<{ applications: AdminApiApplication[]; pagination: Pagination }> =>
    requestJson(`${APPLICATIONS}${buildQuery(query)}`),

  setApplicationStatus: async (
    applicationId: string,
    status: ApplicationStatus
  ): Promise<AdminApiApplication> => {
    const data = await requestJson<{ application: AdminApiApplication }>(
      `${APPLICATIONS}/${encodeURIComponent(applicationId)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    )
    return data.application
  },
}
