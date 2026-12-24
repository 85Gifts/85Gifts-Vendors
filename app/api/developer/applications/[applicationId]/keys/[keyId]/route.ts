import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

type RouteContext = {
  params: Promise<{ applicationId: string; keyId: string }>
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { applicationId, keyId } = await params

  return vendorProxy({
    method: 'DELETE',
    path: `/api-access/applications/${encodeURIComponent(applicationId)}/keys/${encodeURIComponent(keyId)}`,
  })
}
