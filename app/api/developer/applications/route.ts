import { NextRequest } from 'next/server'
import { vendorProxy } from '@/lib/vendor-proxy'

export async function GET() {
  return vendorProxy({ path: '/api-access/applications' })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))

  return vendorProxy({
    method: 'POST',
    path: '/api-access/applications',
    body,
  })
}
