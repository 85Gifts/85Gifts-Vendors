import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

type RouteContext = { params: Promise<{ applicationId: string }> }

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params

  return vendorProxy({
    path: `/api-access/applications/${encodeURIComponent(applicationId)}/keys`,
  })
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params
  const body = await request.json().catch(() => ({}))

  return vendorProxy({
    method: 'POST',
    path: `/api-access/applications/${encodeURIComponent(applicationId)}/keys`,
    body,
  })
}
