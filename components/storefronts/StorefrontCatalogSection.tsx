"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AlertCircle, Eye, EyeOff, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react"
import { cssBackgroundImage } from "@/lib/backgroundImage"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import type { CatalogListingStatus, VendorCatalogListing } from "@/app/types/storefrontCatalog"
import { describeError } from "@/lib/apiErrors"
import { formatNaira } from "@/lib/currency"
import { storefrontCatalogApi } from "@/lib/storefrontCatalogApi"
import {
  formatMarkupPercent,
  sellingPriceLabelAtMarkup,
  wholesalePriceLabel,
} from "@/components/catalog/price"

const PAGE_SIZE = 20
const STATUSES: CatalogListingStatus[] = [
  "live",
  "sold_out",
  "needs_repricing",
  "hidden",
  "removed",
]

const STATUS_LABEL: Record<CatalogListingStatus, string> = {
  live: "Live",
  sold_out: "Sold out",
  needs_repricing: "Needs repricing",
  hidden: "Hidden",
  removed: "Removed",
}

const EMPTY_SUMMARY: Record<CatalogListingStatus, number> = {
  live: 0,
  sold_out: 0,
  needs_repricing: 0,
  hidden: 0,
  removed: 0,
}

function statusClass(status: CatalogListingStatus): string {
  if (status === "live") return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
  if (status === "needs_repricing") return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
  if (status === "removed" || status === "sold_out") {
    return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
  }
  return "bg-muted text-muted-foreground"
}

function parsePrice(value: string): number | null {
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null
}

function parseMarkup(value: string): number | null {
  if (value.trim() === "") return null
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null
}

export function StorefrontCatalogSection({
  storefrontId,
}: {
  storefrontId: string
}) {
  const { toast } = useToast()
  const [items, setItems] = useState<VendorCatalogListing[]>([])
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState<CatalogListingStatus | "all">("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [editing, setEditing] = useState<VendorCatalogListing | null>(null)
  const [pendingRemove, setPendingRemove] = useState<VendorCatalogListing | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await storefrontCatalogApi.list(storefrontId, {
        status: status === "all" ? undefined : status,
        page,
        limit: PAGE_SIZE,
      })
      setItems(result.items ?? [])
      setSummary({ ...EMPTY_SUMMARY, ...(result.summary ?? {}) })
      setPages(result.pagination?.pages ?? 1)
      setTotal(result.pagination?.total ?? 0)
    } catch (err) {
      setError(describeError(err, "Could not load catalog products."))
    } finally {
      setLoading(false)
    }
  }, [storefrontId, status, page])

  useEffect(() => {
    void load()
  }, [load])

  const toggleVisibility = async (item: VendorCatalogListing) => {
    setBusyId(item.catalogProductId)
    try {
      await storefrontCatalogApi.update(storefrontId, item.catalogProductId, {
        isVisible: !item.isVisible,
      })
      await load()
    } catch (err) {
      toast({
        title: "Could not update visibility",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setBusyId(null)
    }
  }

  const removeItem = async (item: VendorCatalogListing) => {
    setBusyId(item.catalogProductId)
    try {
      await storefrontCatalogApi.remove(storefrontId, item.catalogProductId)
      toast({ title: "Removed from storefront" })
      await load()
    } catch (err) {
      toast({
        title: "Could not remove product",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Catalog products</h2>
          <p className="text-sm text-muted-foreground">
            Shared catalog items with your selling price. Shoppers can see them
            and buy them at checkout.
          </p>
        </div>
        <Button onClick={() => setPickerOpen(true)}>
          <Plus className="size-4" />
          Add from catalog
        </Button>
      </div>

      {summary.needs_repricing > 0 && (
        <div className="flex flex-col gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {summary.needs_repricing}{" "}
            {summary.needs_repricing === 1 ? "product needs" : "products need"}{" "}
            repricing. Shoppers cannot see them until the selling price is at
            least the wholesale price.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setStatus("needs_repricing")
              setPage(1)
            }}
          >
            Review
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={status === "all" ? "default" : "outline"}
          onClick={() => {
            setStatus("all")
            setPage(1)
          }}
        >
          All
        </Button>
        {STATUSES.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={status === value ? "default" : "outline"}
            onClick={() => {
              setStatus(value)
              setPage(1)
            }}
          >
            {STATUS_LABEL[value]}
            <span className="text-xs opacity-80">{summary[value] ?? 0}</span>
          </Button>
        ))}
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-destructive/30 py-10 text-center">
          <AlertCircle className="size-8 text-destructive" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border px-4 py-10 text-center text-sm text-muted-foreground">
          No catalog products {status === "all" ? "on this storefront" : "in this status"}.
        </div>
      ) : (
        <div className="divide-y rounded-md border">
          {items.map((item) => {
            const name = item.product?.name ?? item.catalogProductId
            const image = item.product?.images?.[0]
            const busy = busyId === item.catalogProductId
            return (
              <div key={item.catalogProductId} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <div
                  className="size-16 shrink-0 rounded-md bg-muted bg-cover bg-center"
                  style={image ? { backgroundImage: cssBackgroundImage(image) } : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(item.status)}`}>
                      {STATUS_LABEL[item.status]}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Sell {formatNaira(item.sellingPrice)}
                    {item.wholesalePrice != null
                      ? ` · Wholesale ${formatNaira(item.wholesalePrice)}`
                      : ""}
                    {item.margin != null ? ` · Margin ${formatNaira(item.margin)}` : ""}
                    {formatMarkupPercent(item.sellingPrice, item.wholesalePrice)
                      ? ` · Markup ${formatMarkupPercent(item.sellingPrice, item.wholesalePrice)}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={busy || item.wholesalePrice == null} onClick={() => setEditing(item)}>
                    Price
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void toggleVisibility(item)}>
                    {item.isVisible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    {item.isVisible ? "Hide" : "Show"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    disabled={busy}
                    onClick={() => setPendingRemove(item)}
                  >
                    {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                    Remove
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Page {page} of {pages} · {total} products
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= pages || loading} onClick={() => setPage((current) => current + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      <AlertDialog
        open={Boolean(pendingRemove)}
        onOpenChange={(open) => {
          if (!open) setPendingRemove(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove catalog product?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRemove?.product?.name ?? "This product"} will disappear from the public storefront. You can add it again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const item = pendingRemove
                setPendingRemove(null)
                if (item) void removeItem(item)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CatalogPicker
        open={pickerOpen}
        storefrontId={storefrontId}
        onOpenChange={setPickerOpen}
        onAdded={() => {
          setPage(1)
          void load()
        }}
      />

      <PriceDialog
        item={editing}
        storefrontId={storefrontId}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onSaved={() => {
          setEditing(null)
          void load()
        }}
      />
    </section>
  )
}

function CatalogPicker({
  open,
  storefrontId,
  onOpenChange,
  onAdded,
}: {
  open: boolean
  storefrontId: string
  onOpenChange: (open: boolean) => void
  onAdded: () => void
}) {
  const { toast } = useToast()
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [products, setProducts] = useState<StorefrontCatalogBrowseProduct[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [markup, setMarkup] = useState("40")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!open) {
      setSelected([])
      return
    }
    let cancelled = false
    setLoading(true)
    setError("")
    storefrontCatalogApi
      .browse(storefrontId, { q: query || undefined, page, limit: 12, sort: "newest" })
      .then((result) => {
        if (cancelled) return
        setProducts(result.products ?? [])
        setPages(result.pagination?.pages ?? 1)
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, "Could not browse the catalog."))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, storefrontId, query, page, refresh])

  const markupValue = parseMarkup(markup)
  const markupValid = markupValue !== null

  const addSelected = async () => {
    if (markupValue == null || selected.length === 0) return
    setSaving(true)
    try {
      const result = await storefrontCatalogApi.add(
        storefrontId,
        selected.map((catalogProductId) => ({
          catalogProductId,
          markupPercent: markupValue,
        }))
      )
      const added = result.added?.length ?? 0
      const updated = result.updated?.length ?? 0
      const rejected = result.rejected ?? []
      toast({
        title: added || updated ? "Catalog products saved" : "Nothing was added",
        description: [
          added ? `${added} added` : "",
          updated ? `${updated} updated` : "",
          rejected.length ? `${rejected.length} rejected` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        variant: rejected.length && !added && !updated ? "destructive" : "default",
      })
      if (rejected.length) {
        toast({
          title: "Some products were rejected",
          description: rejected.map((item) => item.message).join(" "),
          variant: "destructive",
        })
      }
      const saved = new Set([...(result.added ?? []), ...(result.updated ?? [])])
      setSelected((current) => current.filter((id) => !saved.has(id)))
      setRefresh((current) => current + 1)
      onAdded()
      if (!rejected.length) onOpenChange(false)
    } catch (err) {
      toast({
        title: "Could not add catalog products",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add catalog products</DialogTitle>
          <DialogDescription>
            Wholesale prices are shown so you can set a markup. Shoppers only see your selling price.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search the catalog"
            />
            <div className="space-y-1">
              <Label htmlFor="catalog-markup">Markup %</Label>
              <Input
                id="catalog-markup"
                inputMode="decimal"
                value={markup}
                onChange={(event) => setMarkup(event.target.value)}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {loading ? (
            <Skeleton className="h-40" />
          ) : products.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No catalog products found.</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {products.map((product) => {
                const added = product.listing.added
                const checked = selected.includes(product.id)
                return (
                  <li key={product.id} className="flex items-center gap-3 p-3">
                    <Checkbox
                      checked={checked}
                      disabled={added}
                      onCheckedChange={(value) => {
                        setSelected((current) =>
                          value
                            ? [...current, product.id]
                            : current.filter((id) => id !== product.id)
                        )
                      }}
                      aria-label={`Select ${product.name}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Wholesale {wholesalePriceLabel(product)}
                        {markupValue != null && sellingPriceLabelAtMarkup(product, markupValue)
                          ? ` · Sell ${sellingPriceLabelAtMarkup(product, markupValue)} (+${markupValue}%)`
                          : ""}
                      </p>
                    </div>
                    {added ? <Badge variant="secondary">Added</Badge> : null}
                  </li>
                )
              })}
            </ul>
          )}
          {pages > 1 && (
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                Previous
              </Button>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => void addSelected()} disabled={saving || !markupValid || selected.length === 0}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Add {selected.length || ""} with +{markup || "0"}%
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type StorefrontCatalogBrowseProduct = Awaited<
  ReturnType<typeof storefrontCatalogApi.browse>
>["products"][number]

function PriceDialog({
  item,
  storefrontId,
  onOpenChange,
  onSaved,
}: {
  item: VendorCatalogListing | null
  storefrontId: string
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [sellingPrice, setSellingPrice] = useState("")
  const [variantPrices, setVariantPrices] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!item) return
    setSellingPrice(String(item.sellingPrice))
    const next: Record<string, string> = {}
    item.variants.forEach((variant) => {
      next[variant.key] = String(variant.sellingPrice)
    })
    setVariantPrices(next)
  }, [item])

  const preview = useMemo(() => {
    if (!item || item.wholesalePrice == null) return { invalid: true }
    const base = parsePrice(sellingPrice)
    if (base == null || base < item.wholesalePrice) return { invalid: true }
    for (const variant of item.variants) {
      const price = parsePrice(variantPrices[variant.key] ?? "")
      if (price == null || price < variant.wholesalePrice) return { invalid: true }
    }
    return { invalid: false }
  }, [item, sellingPrice, variantPrices])

  const save = async () => {
    if (!item || preview.invalid) return
    const base = parsePrice(sellingPrice)
    if (base == null) return
    setSaving(true)
    try {
      await storefrontCatalogApi.update(storefrontId, item.catalogProductId, {
        sellingPrice: base,
        ...(item.variants.length > 0
          ? {
              variantPrices: item.variants.map((variant) => ({
                ...(variant.sku ? { sku: variant.sku } : {}),
                ...(variant.size ? { size: variant.size } : {}),
                ...(variant.color ? { color: variant.color } : {}),
                sellingPrice: parsePrice(variantPrices[variant.key] ?? "") ?? base,
              })),
            }
          : {}),
      })
      toast({ title: "Price updated" })
      onSaved()
    } catch (err) {
      toast({
        title: "Could not update price",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set selling price</DialogTitle>
          <DialogDescription>
            {item?.product?.name ?? "Catalog product"}. The price cannot be below wholesale.
          </DialogDescription>
        </DialogHeader>
        {item && (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="selling-price">Default selling price (NGN)</Label>
              <Input
                id="selling-price"
                inputMode="decimal"
                value={sellingPrice}
                onChange={(event) => setSellingPrice(event.target.value)}
              />
              {item.wholesalePrice != null && (
                <p className="text-xs text-muted-foreground">
                  Wholesale {formatNaira(item.wholesalePrice)}
                  {item.variants.length === 0 && parsePrice(sellingPrice) != null
                    ? ` · Margin ${formatNaira(parsePrice(sellingPrice)! - item.wholesalePrice)}`
                    : ""}
                  {item.variants.length === 0 &&
                  formatMarkupPercent(parsePrice(sellingPrice), item.wholesalePrice)
                    ? ` · Markup ${formatMarkupPercent(parsePrice(sellingPrice), item.wholesalePrice)}`
                    : ""}
                </p>
              )}
            </div>
            {item.variants.map((variant) => {
              const value = variantPrices[variant.key] ?? ""
              const price = parsePrice(value)
              const label = [variant.color, variant.size, variant.sku].filter(Boolean).join(" · ") || variant.key
              return (
                <div key={variant.key} className="space-y-1">
                  <Label htmlFor={`variant-${variant.key}`}>{label}</Label>
                  <Input
                    id={`variant-${variant.key}`}
                    inputMode="decimal"
                    value={value}
                    onChange={(event) =>
                      setVariantPrices((current) => ({
                        ...current,
                        [variant.key]: event.target.value,
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Wholesale {formatNaira(variant.wholesalePrice)}
                    {price != null ? ` · Margin ${formatNaira(price - variant.wholesalePrice)}` : ""}
                    {formatMarkupPercent(price, variant.wholesalePrice)
                      ? ` · Markup ${formatMarkupPercent(price, variant.wholesalePrice)}`
                      : ""}
                  </p>
                </div>
              )
            })}
            {preview.invalid && (
              <p className="text-sm text-destructive">
                Every selling price must be a number at or above its wholesale price.
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={saving || preview.invalid}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save price
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
