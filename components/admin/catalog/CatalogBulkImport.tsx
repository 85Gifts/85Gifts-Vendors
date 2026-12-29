"use client"

import { useRef, useState, type ChangeEvent } from "react"
import Link from "next/link"
import { ArrowLeft, Download, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import {
  csvFileProblem,
  formatBulkIssue,
  postFormWithProgress,
  readBulk,
  type BulkRead,
  type BulkResult,
} from "@/lib/bulkProductUpload"

const COLUMN_GUIDE = [
  ["name, category, wholesale_price", "Required. Rows with the same name become variants of one product."],
  ["category", "Name of an existing product category (case-insensitive)."],
  ["wholesale_price", "Product default price. Must match on every row of the same product."],
  ["description, availability, status", "Optional. availability: available or unavailable. status: draft (default) or published."],
  ["tags, image_urls", "Optional. Separate several values with |"],
  ["variant_size, variant_color, variant_sku", "Fill at least one on every row of a variant product."],
  ["variant_price, variant_image_urls", "Optional per-variant price override and images."],
]

type Phase = "idle" | "checking" | "importing"

async function postBulk(
  file: File,
  dryRun: boolean,
  onProgress: (percent: number) => void
): Promise<BulkRead> {
  const body = new FormData()
  body.append("file", file)
  const { payload } = await postFormWithProgress(
    dryRun ? "/api/admin/catalog/bulk?dryRun=true" : "/api/admin/catalog/bulk",
    body,
    onProgress,
    { credentials: "include" }
  )
  return readBulk(payload)
}

export default function CatalogBulkImport() {
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)
  const [phase, setPhase] = useState<Phase>("idle")
  const [downloading, setDownloading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [outcome, setOutcome] = useState<BulkRead | null>(null)
  const [progress, setProgress] = useState(0)

  const result: BulkResult | null = outcome?.result ?? null
  const ready = result?.dryRun ? (result.ready ?? []) : []
  const errors = result?.errors ?? []
  const busy = phase !== "idle"

  const downloadTemplate = async () => {
    setDownloading(true)
    try {
      const response = await fetch("/api/admin/catalog/bulk/template", {
        cache: "no-store",
        credentials: "include",
      })
      if (!response.ok) throw new Error("Could not download the template")
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "catalog-upload-template.csv"
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast({
        title: "Download failed",
        description: err instanceof Error ? err.message : "Could not download the template",
        variant: "destructive",
      })
    } finally {
      setDownloading(false)
    }
  }

  const check = async (next: File) => {
    const id = ++requestId.current
    setPhase("checking")
    setProgress(0)
    setOutcome(null)
    try {
      const read = await postBulk(next, true, setProgress)
      if (id === requestId.current) setOutcome(read)
    } catch {
      if (id === requestId.current) setOutcome({ message: "Upload failed", result: null })
    } finally {
      if (id === requestId.current) setPhase("idle")
    }
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0]
    event.target.value = ""
    if (!next || busy) return
    setFile(next)
    const problem = csvFileProblem(next)
    if (problem) {
      requestId.current += 1
      setOutcome({ message: problem, result: null })
      return
    }
    void check(next)
  }

  const confirmImport = async () => {
    if (!file || ready.length === 0) return
    const id = ++requestId.current
    setPhase("importing")
    setProgress(0)
    try {
      const read = await postBulk(file, false, setProgress)
      if (id !== requestId.current) return
      setOutcome(read)
      const created = read.result?.created ?? read.result?.products?.length ?? 0
      const failed = read.result?.failed ?? read.result?.errors?.length ?? 0
      if (created > 0) {
        toast({
          title: failed > 0 ? "Imported with row errors" : "Products imported",
          description: `${created} created${failed > 0 ? `, ${failed} skipped` : ""}. They start as drafts unless the file said published.`,
          variant: "success",
        })
      } else if (read.message) {
        toast({ title: "Import failed", description: read.message, variant: "destructive" })
      }
    } catch {
      if (id === requestId.current) setOutcome({ message: "Upload failed", result: null })
    } finally {
      if (id === requestId.current) setPhase("idle")
    }
  }

  const created = result && !result.dryRun ? (result.created ?? result.products?.length ?? 0) : 0

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/admin/catalog">
            <ArrowLeft className="mr-2 size-4" /> Catalog
          </Link>
        </Button>
        <h2 className="text-xl font-semibold">Bulk import</h2>
        <p className="text-sm text-muted-foreground">
          Download the template, fill it in, then check the file before importing. Maximum 2 MB and
          500 rows.
        </p>
      </div>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void downloadTemplate()}
            disabled={downloading || busy}
          >
            <Download className="mr-2 size-4" />
            {downloading ? "Downloading..." : "Download template"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload className="mr-2 size-4" /> Choose CSV
          </Button>
        </div>
        <Input
          ref={inputRef}
          type="file"
          accept=".csv"
          aria-label="Upload CSV"
          onChange={onFileChange}
          disabled={busy}
          className="sm:max-w-xs"
        />
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Replace the sample rows in the template, or they will be created as real products.
        </p>
        {file ? (
          <p className="text-sm text-muted-foreground">
            Selected: <span className="font-medium text-foreground">{file.name}</span>
          </p>
        ) : null}
        {phase !== "idle" ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {progress >= 100
                  ? phase === "checking"
                    ? "Processing rows..."
                    : "Importing products..."
                  : "Uploading file..."}
              </span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        ) : null}

        {phase === "idle" && ready.length > 0 ? (
          <div className="space-y-2 rounded-lg border bg-muted/50 p-3 text-sm">
            <p>
              <strong>{ready.length}</strong> product{ready.length === 1 ? "" : "s"} ready
              {errors.length > 0
                ? `, ${errors.length} with errors that will be skipped.`
                : "."}
            </p>
            <Button size="sm" onClick={() => void confirmImport()}>
              Import {ready.length} product{ready.length === 1 ? "" : "s"}
            </Button>
          </div>
        ) : null}

        {outcome && !result ? (
          <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
            {outcome.message ?? "Upload failed"}
          </div>
        ) : null}

        {result && !result.dryRun ? (
          <div
            className={
              created > 0
                ? "rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300"
                : "rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
            }
          >
            {created > 0
              ? `Created ${created} product${created === 1 ? "" : "s"}.`
              : (outcome?.message ?? "No products were imported.")}{" "}
            {created > 0 ? (
              <Link href="/admin/catalog" className="underline">
                View catalog
              </Link>
            ) : null}
          </div>
        ) : null}

        {result && result.dryRun && ready.length === 0 ? (
          <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
            {outcome?.message ?? "No products are ready to import."}
          </div>
        ) : null}

        {result && errors.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Rows</th>
                  <th className="px-3 py-2 font-medium">Product</th>
                  <th className="px-3 py-2 font-medium">Problem</th>
                </tr>
              </thead>
              <tbody>
                {errors.map((row, index) => (
                  <tr key={index} className="border-b align-top last:border-0">
                    <td className="px-3 py-2 whitespace-nowrap">{row.rows?.join(", ") || "—"}</td>
                    <td className="px-3 py-2">{row.name || "—"}</td>
                    <td className="px-3 py-2 text-red-700 dark:text-red-300">
                      {row.message || formatBulkIssue(row)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {result && result.dryRun && ready.length > 0 ? (
          <div className="rounded-lg border p-3">
            <h3 className="text-sm font-semibold">Ready to import ({ready.length})</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {ready.map((row, index) => (
                <li key={`${row.name}-${index}`}>
                  {row.name}
                  {row.rows?.length ? (
                    <span className="text-muted-foreground"> · rows {row.rows.join(", ")}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="space-y-2 rounded-xl border bg-card p-5">
        <h3 className="text-base font-semibold">CSV columns</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {COLUMN_GUIDE.map(([columns, rule]) => (
                <tr key={columns} className="border-b align-top last:border-0">
                  <td className="py-2 pr-3 font-medium">{columns}</td>
                  <td className="py-2 text-muted-foreground">{rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">
          A simple product is one row. A product with variants uses one row per variant. A product
          whose name already exists, or whose SKU is already in use, is rejected as a whole; other
          products in the file are still imported.
        </p>
      </section>
    </div>
  )
}
