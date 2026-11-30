import { NextRequest, NextResponse } from "next/server"
import { config } from "@/config"
import { getVendorAccessToken } from "@/lib/vendor-server"

export const dynamic = "force-dynamic"

/**
 * Forwards a CSV upload to the vendor bulk-import route.
 * The browser sets the multipart boundary; this route forwards that
 * Content-Type and body unchanged. The JSON body is returned as-is,
 * including partial-success and BULK_IMPORT_FAILED shapes.
 */
export async function POST(request: NextRequest) {
  try {
    const accessToken = await getVendorAccessToken()
    if (!accessToken) {
      return NextResponse.json(
        { message: "Access token required", code: "TOKEN_REQUIRED" },
        { status: 401 }
      )
    }

    const contentType = request.headers.get("content-type") || ""
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return NextResponse.json(
        { message: "A CSV file is required", code: "FILE_REQUIRED" },
        { status: 400 }
      )
    }

    const base = config.BACKEND_URL.replace(/\/+$/, "")
    const url = new URL(`${base}/api/vendors/products/bulk`)
    const dryRun = request.nextUrl.searchParams.get("dryRun")
    if (dryRun) {
      url.searchParams.set("dryRun", dryRun)
    }

    // Forward the browser's multipart body unchanged, including its boundary.
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
      },
      body: await request.arrayBuffer(),
    })

    const payload = await response.json().catch(() => ({ message: "Upload failed" }))
    return NextResponse.json(payload, { status: response.status })
  } catch (error) {
    console.error("Product bulk upload error:", error)
    return NextResponse.json({ message: "Upload failed" }, { status: 500 })
  }
}
