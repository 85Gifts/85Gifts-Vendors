import { NextRequest } from 'next/server'
import { adminProxy } from '@/lib/admin-proxy'

export async function GET(request: NextRequest) {
  const query: Record<string, string> = {}
  request.nextUrl.searchParams.forEach((value, key) => {
    query[key] = value
  })

  return adminProxy({ path: '/api-access/applications', query })
}
