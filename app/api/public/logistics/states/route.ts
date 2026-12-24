import { NextRequest } from 'next/server'
import { publicProxy } from '@/lib/public-proxy'

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get('provider') || 'fez'
  return publicProxy({
    path: '/logistics/states',
    query: { provider },
  })
}
