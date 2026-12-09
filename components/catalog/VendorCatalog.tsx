"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { vendorCatalogApi } from "@/lib/vendorCatalogApi"
import { describeError, isApiRequestError } from "@/lib/apiErrors"
import type { Pagination } from "@/app/types/apiAccess"
import type {
  CatalogAvailability,
  CatalogCategory,
  CatalogProduct,
  CatalogSort,
} from "@/app/types/catalog"
import { wholesalePriceLabel } from "./price"

const PAGE_SIZE = 20
const SORTS: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
]

function parsePrice(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const numeric = Number(trimmed)
  return Number.isFinite(numeric) ? numeric : undefined
}

export default function VendorCatalog() {
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [categories, setCategories] = useState<CatalogCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [searchInput, setSearchInput] = useState("")
  const [q, setQ] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [tags, setTags] = useState("")
  const [minInput, setMinInput] = useState("")
  const [maxInput, setMaxInput] = useState("")
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [category, setCategory] = useState("all")
  const [availability, setAvailability] = useState<CatalogAvailability | "all">("all")
  const [sort, setSort] = useState<CatalogSort>("newest")
  const [page, setPage] = useState(1)
  const requestId = useRef(0)

  useEffect(() => {
    vendorCatalogApi
      .categories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTags(tagsInput.trim())
      setMinPrice(minInput.trim())
      setMaxPrice(maxInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [tagsInput, minInput, maxInput])

  const priceProblem = (() => {
    const min = parsePrice(minPrice)
    const max = parsePrice(maxPrice)
    if (minPrice && min === undefined) return "Minimum price must be a number"
    if (maxPrice && max === undefined) return "Maximum price must be a number"
    if (min !== undefined && min < 0) return "Minimum price cannot be negative"
    if (max !== undefined && max < 0) return "Maximum price cannot be negative"
    if (min !== undefined && max !== undefined && min > max) {
      return "Minimum price cannot be above the maximum"
    }
    return ""
  })()

  const load = useCallback(async () => {
    if (priceProblem) {
      setLoading(false)
      setError("")
      return
    }
    const id = ++requestId.current
    setLoading(true)
    setError("")
    try {
      const data = await vendorCatalogApi.list({
        page,
        limit: PAGE_SIZE,
        q: q || undefined,
        category: category === "all" ? undefined : category,
        tags: tags || undefined,
        availability: availability === "all" ? undefined : availability,
        sort,
        minPrice: parsePrice(minPrice),
        maxPrice: parsePrice(maxPrice),
      })
      if (id !== requestId.current) return
      setProducts(data.products ?? [])
      setPagination(data.pagination ?? null)
    } catch (err) {
      if (id !== requestId.current) return
      const detail = isApiRequestError(err)
        ? err.fieldErrors.map((item) => `${item.field}: ${item.message}`).join("; ")
        : ""
      setError(detail || describeError(err, "Failed to load the catalog"))
      setProducts([])
      setPagination(null)
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [page, q, category, tags, availability, sort, minPrice, maxPrice, priceProblem])

  useEffect(() => {
    void load()
  }, [load])

  const changeFilter = (apply: () => void) => {
    apply()
    setPage(1)
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        The shared product catalog. Prices shown are wholesale prices in NGN. You set your own
        selling price when you add a product to a storefront.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Label htmlFor="catalog-search" className="sr-only">
            Search
          </Label>
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            id="catalog-search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, tags, or description"
            className="pl-8"
          />
        </div>
        <Select
          value={category}
          onValueChange={(value) => changeFilter(() => setCategory(value))}
        >
          <SelectTrigger aria-label="Category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name} ({item.productCount})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => changeFilter(() => setSort(value as CatalogSort))}>
          <SelectTrigger aria-label="Sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={availability}
          onValueChange={(value) =>
            changeFilter(() => setAvailability(value as CatalogAvailability | "all"))
          }
        >
          <SelectTrigger aria-label="Availability">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any availability</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="unavailable">Unavailable</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="number"
          min="0"
          inputMode="decimal"
          aria-label="Minimum wholesale price"
          placeholder="Min price"
          value={minInput}
          onChange={(event) => setMinInput(event.target.value)}
        />
        <Input
          type="number"
          min="0"
          inputMode="decimal"
          aria-label="Maximum wholesale price"
          placeholder="Max price"
          value={maxInput}
          onChange={(event) => setMaxInput(event.target.value)}
        />
        <Input
          aria-label="Tags"
          placeholder="Tags, e.g. gift, home"
          value={tagsInput}
          onChange={(event) => setTagsInput(event.target.value)}
        />
      </div>

      {priceProblem ? (
        <p className="text-sm text-destructive">{priceProblem}</p>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : error || priceProblem ? null : products.length === 0 ? (
        <div className="rounded-xl border py-16 text-center text-sm text-muted-foreground">
          No published products match these filters.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/dashboard/catalog/${encodeURIComponent(product.id)}`}
              className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20"
            >
              {product.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.images[0]}
                  alt=""
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <div className="aspect-square w-full bg-muted" />
              )}
              <div className="flex flex-1 flex-col gap-1 p-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="line-clamp-2 text-sm font-medium group-hover:underline">
                    {product.name}
                  </h2>
                  {product.availability === "unavailable" ? (
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      Unavailable
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {product.category?.name ?? "No category"}
                </p>
                <p className="mt-auto pt-2 text-sm font-medium">
                  <span className="mr-1 text-xs font-normal text-muted-foreground">Wholesale</span>
                  {wholesalePriceLabel(product)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination && pagination.pages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pagination.page} of {pagination.pages} · {pagination.total} products
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.pages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
