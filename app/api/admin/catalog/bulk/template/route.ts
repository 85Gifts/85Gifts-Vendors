import { NextResponse } from 'next/server'
import { ADMIN_API_URL, getAdminAccessToken } from '@/lib/admin-server'

export const dynamic = 'force-dynamic'

/**
 * Downloads the catalog CSV template. The upstream body is the file itself,
 * so the bytes are forwarded rather than parsed as JSON.
 */
export async function GET() {
  try {
    const accessToken = await getAdminAccessToken()
    if (!accessToken) {
      return NextResponse.json(
        { success: false, message: 'Access token required', code: 'TOKEN_REQUIRED' },
        { status: 401 }
      )
    }

    const base = ADMIN_API_URL.replace(/\/+$/, '')
    const response = await fetch(`${base}/api/admin/catalog/bulk/template`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    })

    if (!response.ok) {
      const data = await response
        .json()
        .catch(() => ({ success: false, message: 'Could not download the template' }))
      return NextResponse.json(data, { status: response.status })
    }

    const bytes = await response.arrayBuffer()
    const contentType = response.headers.get('content-type') || 'text/csv; charset=utf-8'

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': 'attachment; filename="catalog-upload-template.csv"',
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('Admin catalog template download error:', error)
    return NextResponse.json(
      { success: false, message: 'Could not download the template' },
      { status: 500 }
    )
  }
}
