import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

type RouteContext = { params: Promise<{ applicationId: string }> }

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params

  return vendorProxy({
    path: `/api-access/applications/${encodeURIComponent(applicationId)}`,
  })
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params
  const body = await request.json().catch(() => ({}))

  return vendorProxy({
    method: 'PATCH',
    path: `/api-access/applications/${encodeURIComponent(applicationId)}`,
    body,
  })
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params

  return vendorProxy({
    method: 'DELETE',
    path: `/api-access/applications/${encodeURIComponent(applicationId)}`,
  })
}
