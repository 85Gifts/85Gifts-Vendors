import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  return adminProxy({
    method: 'PATCH',
    path: `/orders/${encodeURIComponent(id)}/fulfillment`,
    body,
  })
}
