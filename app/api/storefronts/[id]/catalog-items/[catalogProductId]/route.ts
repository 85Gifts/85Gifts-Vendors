import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; catalogProductId: string }> }
) {
  const { id, catalogProductId } = await params
  const body = await request.json().catch(() => ({}))

  return vendorProxy({
    method: 'PATCH',
    path: `/storefronts/${encodeURIComponent(id)}/catalog-items/${encodeURIComponent(catalogProductId)}`,
    body,
  })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; catalogProductId: string }> }
) {
  const { id, catalogProductId } = await params

  return vendorProxy({
    method: 'DELETE',
    path: `/storefronts/${encodeURIComponent(id)}/catalog-items/${encodeURIComponent(catalogProductId)}`,
  })
}
