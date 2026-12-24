import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

type RouteContext = { params: Promise<{ applicationId: string }> }

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { applicationId } = await params
  const body = await request.json().catch(() => ({}))

  return adminProxy({
    method: 'PATCH',
    path: `/api-access/applications/${encodeURIComponent(applicationId)}/status`,
    body,
  })
}
