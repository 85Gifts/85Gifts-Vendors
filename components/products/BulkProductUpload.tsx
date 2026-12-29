"use client"

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { Download, Upload } from "lucide-react"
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
  {
    columns: "name, category, price",
    rule: "Required for a simple product",
  },
  {
    columns: "stock",
    rule: "Optional, defaults to 0",
  },
  {
    columns: "description, sku, tags, image_urls, is_active",
    rule: "Optional",
  },
  {
    columns: "tags, image_urls",
    rule: "Several values separated by |. Images are http or https URLs",
  },
  {
    columns: "is_active",
    rule: "true or false",
  },
  {
    columns: "variant_size, variant_color, variant_sku, variant_price, variant_stock, variant_image_urls",
    rule: "Leave blank for a simple product",
  },
]

type Phase = "idle" | "checking" | "importing"

type BulkUploadContextValue = {
  downloading: boolean
  busy: boolean
  downloadTemplate: () => Promise<void>
  openFilePicker: () => void
  panel: ReactNode
}

const BulkUploadContext = createContext<BulkUploadContextValue | null>(null)

function useBulkUpload() {
  const value = useContext(BulkUploadContext)
  if (!value) {
    throw new Error("Bulk upload actions are rendered inside the products page")
  }
  return value
}

async function postBulk(
  file: File,
  dryRun: boolean,
  onProgress: (percent: number) => void
): Promise<BulkRead> {
  const body = new FormData()
  body.append("file", file)
  const { payload } = await postFormWithProgress(
    dryRun ? "/api/products/bulk?dryRun=true" : "/api/products/bulk",
    body,
    onProgress
  )
  return readBulk(payload)
}

function resultSummary(message: string | null, result: BulkResult | null) {
  if (!result) {
    return message ? { tone: "error" as const, text: message } : null
  }

  if (result.dryRun) {
    const ready = result.ready?.length ?? 0
    const failed = result.errors?.length ?? 0
    if (ready === 0) {
      return {
        tone: "error" as const,
        text: message ?? "No rows are ready to import.",
      }
    }
    const failedNote = failed > 0 ? ` ${failed} row${failed === 1 ? "" : "s"} need a fix and will be skipped.` : ""
    return {
      tone: "info" as const,
      text: `${ready} product${ready === 1 ? "" : "s"} ready to import.${failedNote} Confirm to create them.`,
    }
  }

  const created = result.created ?? result.products?.length ?? 0
  const failed = result.failed ?? result.errors?.length ?? 0
  if (created > 0 && failed > 0) {
    return {
      tone: "success" as const,
      text: `Created ${created} product${created === 1 ? "" : "s"}. ${failed} row${failed === 1 ? "" : "s"} could not be imported.`,
    }
  }
  if (created > 0) {
    return {
      tone: "success" as const,
      text: `Created ${created} product${created === 1 ? "" : "s"}.`,
    }
  }
  return {
    tone: "error" as const,
    text: message ?? "No products were imported.",
  }
}

export function BulkProductUpload({
  onImported,
  children,
}: {
  onImported: () => void | Promise<void>
  children: ReactNode
}) {
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)
  const [phase, setPhase] = useState<Phase>("idle")
  const [downloading, setDownloading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [outcome, setOutcome] = useState<BulkRead | null>(null)
  const [progress, setProgress] = useState(0)

  const downloadTemplate = useCallback(async () => {
    setDownloading(true)
    try {
      const response = await fetch("/api/products/bulk/template", { cache: "no-store" })
      if (!response.ok) throw new Error("Could not download the template")
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "product-upload-template.csv"
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Could not download the template",
        variant: "destructive",
      })
    } finally {
      setDownloading(false)
    }
  }, [toast])

  const openFilePicker = useCallback(() => {
    document.getElementById("product-bulk-upload")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    })
    fileInputRef.current?.click()
  }, [])

  const checkFile = useCallback(async (nextFile: File) => {
    const id = ++requestId.current
    setPhase("checking")
    setProgress(0)
    setOutcome(null)
    try {
      const next = await postBulk(nextFile, true, setProgress)
      if (id !== requestId.current) return
      setOutcome(next)
    } catch {
      if (id !== requestId.current) return
      setOutcome({ message: "Upload failed", result: null })
    } finally {
      if (id === requestId.current) setPhase("idle")
    }
  }, [])

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0]
    event.target.value = ""
    if (!nextFile || phase === "importing") return

    setFile(nextFile)
    const problem = csvFileProblem(nextFile)
    if (problem) {
      requestId.current += 1
      setPhase("idle")
      setOutcome({ message: problem, result: null })
      return
    }
    void checkFile(nextFile)
  }

  const confirmImport = async () => {
    if (!file || !outcome?.result?.dryRun) return
    const ready = outcome.result.ready ?? []
    if (ready.length === 0) return

    const id = ++requestId.current
    setPhase("importing")
    setProgress(0)
    try {
      const next = await postBulk(file, false, setProgress)
      if (id !== requestId.current) return
      setOutcome(next)

      if (next.result) {
        await onImported()
      }

      const created = next.result?.created ?? next.result?.products?.length ?? 0
      const failed = next.result?.failed ?? next.result?.errors?.length ?? 0
      if (next.result && created > 0) {
        toast({
          title: failed > 0 ? "Products imported with row errors" : "Products imported",
          description:
            failed > 0
              ? `${created} created. ${failed} row${failed === 1 ? "" : "s"} could not be imported.`
              : `${created} product${created === 1 ? "" : "s"} created.`,
          variant: "success",
        })
      } else if (next.message) {
        toast({
          title: "Upload failed",
          description: next.message,
          variant: "destructive",
        })
      }
    } catch {
      if (id !== requestId.current) return
      setOutcome({ message: "Upload failed", result: null })
      toast({
        title: "Upload failed",
        description: "Upload failed",
        variant: "destructive",
      })
    } finally {
      if (id === requestId.current) setPhase("idle")
    }
  }

  const busy = phase === "checking" || phase === "importing"

  const panel = (
    <BulkUploadPanel
      file={file}
      phase={phase}
      progress={progress}
      outcome={outcome}
      fileInputRef={fileInputRef}
      onFileChange={onFileChange}
      onConfirm={() => void confirmImport()}
      onRetry={() => file && void checkFile(file)}
    />
  )

  return (
    <BulkUploadContext.Provider
      value={{
        downloading,
        busy,
        downloadTemplate,
        openFilePicker,
        panel,
      }}
    >
      {children}
    </BulkUploadContext.Provider>
  )
}

export function BulkUploadPanelSlot() {
  return useBulkUpload().panel
}

export function BulkUploadActions() {
  const { downloading, busy, downloadTemplate, openFilePicker } = useBulkUpload()

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void downloadTemplate()}
        disabled={downloading || busy}
        className="flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        {downloading ? "Downloading…" : "Download template"}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={openFilePicker}
        disabled={busy}
        className="flex items-center gap-2"
      >
        <Upload className="w-4 h-4" />
        Upload CSV
      </Button>
    </>
  )
}

function BulkUploadPanel({
  file,
  phase,
  progress,
  outcome,
  fileInputRef,
  onFileChange,
  onConfirm,
  onRetry,
}: {
  file: File | null
  phase: Phase
  progress: number
  outcome: BulkRead | null
  fileInputRef: RefObject<HTMLInputElement | null>
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onConfirm: () => void
  onRetry: () => void
}) {
  const result = outcome?.result ?? null
  const summary = outcome ? resultSummary(outcome.message, result) : null
  const ready = result?.dryRun ? result.ready ?? [] : []
  const canImport = phase === "idle" && ready.length > 0
  const showRetry = phase === "idle" && !!file && !!outcome && !result && !csvFileProblem(file)

  return (
    <section
      id="product-bulk-upload"
      className="scroll-mt-24 bg-card border border-border rounded-xl p-6 text-foreground space-y-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Upload products</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Download the template, replace the sample rows, then check the file before creating products.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BulkUploadActions />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              aria-label="Upload CSV"
              aria-describedby="csv-sample-note"
              onChange={onFileChange}
              disabled={phase === "checking" || phase === "importing"}
              className="cursor-pointer sm:max-w-xs"
            />
          </div>
          <p id="csv-sample-note" className="text-sm text-amber-700 dark:text-amber-300">
            Replace the three sample rows in the template, or they will be created as real products.
          </p>
          {file ? (
            <p className="text-sm text-muted-foreground">
              Selected file: <span className="font-medium text-foreground">{file.name}</span>
            </p>
          ) : null}
          {phase !== "idle" ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {progress >= 100
                    ? phase === "checking"
                      ? "Processing rows…"
                      : "Importing products…"
                    : "Uploading file…"}
                </span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          ) : null}
          {canImport ? (
            <Button type="button" size="sm" onClick={onConfirm}>
              Import {ready.length} product{ready.length === 1 ? "" : "s"}
            </Button>
          ) : null}
          {showRetry ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              Check file again
            </Button>
          ) : null}
        </div>

        <div className="space-y-3 text-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Column</th>
                  <th className="py-2 font-medium">Rule</th>
                </tr>
              </thead>
              <tbody>
                {COLUMN_GUIDE.map((row) => (
                  <tr key={row.columns} className="border-b border-border/70 align-top last:border-0">
                    <td className="py-2 pr-3 font-medium break-words">{row.columns}</td>
                    <td className="py-2 text-muted-foreground">{row.rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-muted-foreground">
            One product name on one row creates one product. The same name on several rows creates one product with one variant per row. Those rows must use the same category, description, tags, image URLs, and is_active, and each needs a variant size, color, or SKU plus variant_price.
          </p>
          <p className="text-muted-foreground">
            A name you already have, or a SKU already in use, comes back as a row error. The upload does not update existing products.
          </p>
        </div>
      </div>

      {summary ? (
        <div
          className={
            summary.tone === "success"
              ? "rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300"
              : summary.tone === "info"
                ? "rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm"
                : "rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
          }
        >
          {summary.text}
        </div>
      ) : null}

      {result ? (
        <div className={`grid gap-4 ${result.dryRun ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <ResultList
            title="Created products"
            empty={result.dryRun ? "None yet. Confirm the import to create them." : "None"}
            items={(result.products ?? []).map((product) => product.name || "Untitled product")}
          />
          {result.dryRun ? (
            <ResultList
              title="Ready to import"
              empty="None"
              items={ready.map((row) => formatBulkIssue(row))}
            />
          ) : null}
          <ResultList
            title="Failed rows"
            empty="None"
            items={(result.errors ?? []).map((row) => formatBulkIssue(row))}
            tone="error"
          />
        </div>
      ) : null}
    </section>
  )
}

function ResultList({
  title,
  items,
  empty,
  tone = "default",
}: {
  title: string
  items: string[]
  empty: string
  tone?: "default" | "error"
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <h3 className="text-sm font-semibold">
        {title}
        <span className="ml-1 font-normal text-muted-foreground">({items.length})</span>
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul
          className={`mt-2 space-y-1.5 text-sm ${
            tone === "error" ? "text-red-700 dark:text-red-300" : ""
          }`}
        >
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="break-words">
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
