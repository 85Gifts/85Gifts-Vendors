import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_API_URL, getAdminAccessToken } from '@/lib/admin-server'

export const dynamic = 'force-dynamic'

/**
 * Forwards a CSV upload to the admin catalog bulk-import route. The browser
 * sets the multipart boundary; the Content-Type and body are forwarded
 * unchanged, and the JSON result (including partial-success and
 * BULK_IMPORT_FAILED shapes) is returned as-is.
 */
export async function POST(request: NextRequest) {
  try {
    const accessToken = await getAdminAccessToken()
    if (!accessToken) {
      return NextResponse.json(
        { success: false, message: 'Access token required', code: 'TOKEN_REQUIRED' },
        { status: 401 }
      )
    }

    const contentType = request.headers.get('content-type') || ''
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return NextResponse.json(
        { success: false, message: 'A CSV file is required', code: 'FILE_REQUIRED' },
        { status: 400 }
      )
    }

    const base = ADMIN_API_URL.replace(/\/+$/, '')
    const url = new URL(`${base}/api/admin/catalog/bulk`)
    const dryRun = request.nextUrl.searchParams.get('dryRun')
    if (dryRun) url.searchParams.set('dryRun', dryRun)

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType,
      },
      body: await request.arrayBuffer(),
    })

    const payload = await response
      .json()
      .catch(() => ({ success: false, message: 'Upload failed' }))
    return NextResponse.json(payload, { status: response.status })
  } catch (error) {
    console.error('Admin catalog bulk upload error:', error)
    return NextResponse.json(
      { success: false, message: 'Upload failed' },
      { status: 500 }
    )
  }
}
