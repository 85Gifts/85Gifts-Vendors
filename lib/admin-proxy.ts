import { NextResponse } from 'next/server'
import { adminFetchHttp } from '@/lib/admin-server'

type AdminFetchArgs = Parameters<typeof adminFetchHttp>[0]

/**
 * Runs an admin API call and forwards the upstream status and body unchanged,
 * so the client sees the original 4xx codes and error shapes.
 */
export async function adminProxy(options: AdminFetchArgs): Promise<NextResponse> {
  try {
    const { status, data } = await adminFetchHttp(options)

    if (status === 204) {
      return new NextResponse(null, { status })
    }

    return NextResponse.json(data, { status })
  } catch (error) {
    console.error('Admin proxy error:', error)
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    )
  }
}
