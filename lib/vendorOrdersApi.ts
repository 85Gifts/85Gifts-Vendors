import { requestJson } from '@/lib/apiErrors'
import type {
  VendorOrder,
  VendorOrderFulfilledBy,
  VendorOrderFulfillmentStatus,
  VendorOrderPaymentStatus,
  VendorOrdersPage,
} from '@/app/types/vendorOrder'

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

export interface VendorOrderListQuery {
  page?: number
  limit?: number
  storefrontId?: string
  paymentStatus?: VendorOrderPaymentStatus
  fulfillmentStatus?: VendorOrderFulfillmentStatus
  fulfilledBy?: VendorOrderFulfilledBy
  search?: string
}

function asOrder(data: unknown): VendorOrder {
  const record = data as { order?: VendorOrder } & VendorOrder
  if (record?.order?._id) return record.order
  return record
}

function asPage(data: unknown): VendorOrdersPage {
  const record = data as VendorOrdersPage
  return {
    orders: record?.orders ?? [],
    pagination: record?.pagination ?? {
      page: 1,
      limit: 20,
      total: 0,
      pages: 0,
    },
  }
}

export const vendorOrdersApi = {
  list: async (query: VendorOrderListQuery = {}): Promise<VendorOrdersPage> =>
    asPage(await requestJson(`/api/vendors/orders${buildQuery(query)}`)),

  get: async (id: string): Promise<VendorOrder> =>
    asOrder(await requestJson(`/api/vendors/orders/${encodeURIComponent(id)}`)),

  updateFulfillment: async (
    id: string,
    fulfillmentStatus: VendorOrderFulfillmentStatus
  ): Promise<VendorOrder> =>
    asOrder(
      await requestJson(`/api/vendors/orders/${encodeURIComponent(id)}/fulfillment`, {
        method: 'PATCH',
        body: JSON.stringify({ fulfillmentStatus }),
      })
    ),
}
