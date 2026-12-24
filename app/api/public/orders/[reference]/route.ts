import { NextRequest } from 'next/server'
import { publicProxy } from '@/lib/public-proxy'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { reference } = await params
  return publicProxy({
    path: `/orders/${encodeURIComponent(reference)}`,
  })
}
