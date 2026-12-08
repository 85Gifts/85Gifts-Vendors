import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

export async function GET(request: NextRequest) {
  const query: Record<string, string> = {}
  request.nextUrl.searchParams.forEach((value, key) => {
    query[key] = value
  })

  return adminProxy({ path: '/catalog', query })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))

  return adminProxy({ method: 'POST', path: '/catalog', body })
}
