import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const query: Record<string, string> = {}
  for (const key of ['status', 'page', 'limit']) {
    const value = request.nextUrl.searchParams.get(key)
    if (value) query[key] = value
  }

  return vendorProxy({
    path: `/storefronts/${encodeURIComponent(id)}/catalog-items`,
    query,
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json().catch(() => ({}))

  return vendorProxy({
    method: 'POST',
    path: `/storefronts/${encodeURIComponent(id)}/catalog-items`,
    body,
  })
}
