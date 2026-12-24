"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Archive, Pencil, Plus, Search, Upload } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/use-toast"
import { adminApi } from "@/lib/adminApi"
import { adminCatalogApi } from "@/lib/adminCatalogApi"
import { describeError } from "@/lib/apiErrors"
import { formatNaira } from "@/components/admin/catalog/format"
import type { Category } from "@/app/types/category"
import type { Pagination } from "@/app/types/apiAccess"
import type { AdminCatalogProduct, CatalogStatus } from "@/app/types/catalog"

const STATUS_STYLES: Record<CatalogStatus, string> = {
  draft: "bg-muted text-foreground",
  published: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  archived: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
}

const PAGE_SIZE = 20

export default function AdminCatalog() {
  const { toast } = useToast()

  const [products, setProducts] = useState<AdminCatalogProduct[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [statusTab, setStatusTab] = useState<CatalogStatus | "all">("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [busySlug, setBusySlug] = useState<string | null>(null)

  useEffect(() => {
    adminApi
      .listCategories("product")
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await adminCatalogApi.list({
        page,
        limit: PAGE_SIZE,
        status: statusTab === "all" ? undefined : statusTab,
        category: categoryFilter === "all" ? undefined : categoryFilter,
        search: search || undefined,
      })
      setProducts(data.products ?? [])
      setPagination(data.pagination ?? null)
    } catch (err) {
      setError(describeError(err, "Failed to load catalog"))
    } finally {
      setLoading(false)
    }
  }, [page, statusTab, categoryFilter, search])

  useEffect(() => {
    void load()
  }, [load])

  const changeStatus = async (product: AdminCatalogProduct, status: CatalogStatus) => {
    setBusySlug(product.id)
    try {
      await adminCatalogApi.setStatus(product.id, status)
      toast({
        title:
          status === "published"
            ? "Product published"
            : status === "archived"
              ? "Product archived"
              : "Product moved to draft",
        description: product.name,
        variant: "success",
      })
      await load()
    } catch (err) {
      toast({
        title: "Status change failed",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setBusySlug(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          The shared catalog read by vendors through the API. Prices are wholesale prices in NGN.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/catalog/bulk">
              <Upload className="mr-2 size-4" /> Bulk import
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/catalog/new">
              <Plus className="mr-2 size-4" /> New product
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={statusTab}
          onValueChange={(value) => {
            setStatusTab(value as CatalogStatus | "all")
            setPage(1)
          }}
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
            <TabsTrigger value="published">Published</TabsTrigger>
            <TabsTrigger value="archived">Archived</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, tag, or SKU"
              className="pl-8 sm:w-64"
            />
          </div>
          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              setCategoryFilter(value)
              setPage(1)
            }}
          >
            <SelectTrigger className="sm:w-[180px]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category._id} value={category._id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="hidden md:table-cell">Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="hidden lg:table-cell">Variants</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No catalog products match these filters.
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                const busy = busySlug === product.id
                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {product.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.images[0]}
                            alt=""
                            className="size-10 shrink-0 rounded-md border object-cover"
                          />
                        ) : (
                          <div className="size-10 shrink-0 rounded-md border bg-muted" />
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/admin/catalog/${encodeURIComponent(product.id)}`}
                            className="block truncate font-medium hover:underline"
                          >
                            {product.name}
                          </Link>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="truncate">{product.id}</span>
                            {product.availability === "unavailable" ? (
                              <Badge variant="outline" className="text-[10px]">
                                Unavailable
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-sm md:table-cell">
                      {product.category?.name ?? (
                        <span className="text-muted-foreground">No category</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{formatNaira(product.wholesalePrice)}</TableCell>
                    <TableCell className="hidden text-sm lg:table-cell">
                      {product.variants.length}
                    </TableCell>
                    <TableCell>
                      <Badge className={`capitalize ${STATUS_STYLES[product.status]}`}>
                        {product.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {product.status === "published" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void changeStatus(product, "draft")}
                          >
                            Unpublish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void changeStatus(product, "published")}
                          >
                            Publish
                          </Button>
                        )}
                        <Button asChild size="icon" variant="ghost" title="Edit">
                          <Link href={`/admin/catalog/${encodeURIComponent(product.id)}`}>
                            <Pencil className="size-4" />
                          </Link>
                        </Button>
                        {product.status !== "archived" ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Archive"
                            disabled={busy}
                            onClick={() => void changeStatus(product, "archived")}
                          >
                            <Archive className="size-4" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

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
