export type BulkCreatedProduct = {
  id?: string
  name: string
}

export type BulkReadyRow = {
  name: string
  rows?: number[]
}

export type BulkRowError = {
  rows?: number[]
  name?: string
  message?: string
}

export type BulkResult = {
  dryRun?: boolean
  created?: number
  failed?: number
  products?: BulkCreatedProduct[]
  ready?: BulkReadyRow[]
  errors?: BulkRowError[]
}

export type BulkRead = {
  message: string | null
  result: BulkResult | null
}

const CSV_MAX_BYTES = 2 * 1024 * 1024

export function csvFileProblem(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return "Choose a file that ends in .csv."
  }
  if (file.size > CSV_MAX_BYTES) {
    return "CSV must be 2 MB or smaller."
  }
  return null
}

/**
 * Normalizes the three bulk-import JSON shapes before rendering.
 * A partial import (`success: true` with row errors) stays a success and
 * still returns those errors on `result`.
 */
export function readBulk(payload: any): BulkRead {
  if (payload?.error?.message) {
    return { message: payload.error.message, result: null }
  }
  if (payload?.success) {
    return { message: null, result: payload.data ?? null }
  }
  if (payload?.code === "BULK_IMPORT_FAILED") {
    return { message: payload.message ?? null, result: payload.errors ?? null }
  }
  return { message: payload?.message ?? "Upload failed", result: null }
}

export function formatBulkIssue(row: { rows?: number[]; name?: string; message?: string }): string {
  const rows = row.rows?.length
    ? `${row.rows.length > 1 ? "Rows" : "Row"} ${row.rows.join(", ")}`
    : "Row"
  return [rows, row.name, row.message].filter(Boolean).join(" · ")
}
