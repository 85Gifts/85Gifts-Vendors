import { NextRequest } from 'next/server'
import { publicProxy } from '@/lib/public-proxy'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  return publicProxy({
    method: 'POST',
    path: '/logistics/quote',
    body,
  })
}
