import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

type RouteContext = { params: Promise<{ slug: string }> }

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { slug } = await params

  return adminProxy({ path: `/catalog/${encodeURIComponent(slug)}` })
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params
  const body = await request.json().catch(() => ({}))

  return adminProxy({
    method: 'PUT',
    path: `/catalog/${encodeURIComponent(slug)}`,
    body,
  })
}
