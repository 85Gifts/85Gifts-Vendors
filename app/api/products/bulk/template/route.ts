import { NextResponse } from "next/server"
import { config } from "@/config"
import { getVendorAccessToken } from "@/lib/vendor-server"

export const dynamic = "force-dynamic"

/**
 * Downloads the product CSV template. The upstream body is the file itself,
 * so this route forwards the bytes and does not parse them as JSON.
 */
export async function GET() {
  try {
    const accessToken = await getVendorAccessToken()
    if (!accessToken) {
      return NextResponse.json(
        { message: "Access token required", code: "TOKEN_REQUIRED" },
        { status: 401 }
      )
    }

    const base = config.BACKEND_URL.replace(/\/+$/, "")
    const response = await fetch(`${base}/api/vendors/products/bulk/template`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    })

    if (!response.ok) {
      const data = await response.json().catch(() => ({
        message: "Could not download the template",
      }))
      return NextResponse.json(data, { status: response.status })
    }

    const bytes = await response.arrayBuffer()
    const contentType = response.headers.get("content-type") || "text/csv; charset=utf-8"

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": 'attachment; filename="product-upload-template.csv"',
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    console.error("Product template download error:", error)
    return NextResponse.json(
      { message: "Could not download the template" },
      { status: 500 }
    )
  }
}
