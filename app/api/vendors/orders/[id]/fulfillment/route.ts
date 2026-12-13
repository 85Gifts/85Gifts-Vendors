import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  return vendorProxy({
    method: 'PATCH',
    path: `/orders/${encodeURIComponent(id)}/fulfillment`,
    body,
  })
}
