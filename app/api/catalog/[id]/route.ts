import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params

  return vendorProxy({ path: `/catalog/${encodeURIComponent(id)}` })
}
