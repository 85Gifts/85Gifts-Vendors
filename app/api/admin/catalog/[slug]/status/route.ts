import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

type RouteContext = { params: Promise<{ slug: string }> }

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params
  const body = await request.json().catch(() => ({}))

  return adminProxy({
    method: 'PATCH',
    path: `/catalog/${encodeURIComponent(slug)}/status`,
    body,
  })
}
