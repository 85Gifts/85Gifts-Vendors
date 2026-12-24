import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const query: Record<string, string> = {}
  request.nextUrl.searchParams.forEach((value, key) => {
    query[key] = value
  })

  return vendorProxy({
    path: `/storefronts/${encodeURIComponent(id)}/catalog`,
    query,
  })
}
