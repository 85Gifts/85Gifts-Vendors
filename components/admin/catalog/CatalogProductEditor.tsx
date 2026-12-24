"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Plus, Trash2, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { adminApi } from "@/lib/adminApi"
import { adminCatalogApi } from "@/lib/adminCatalogApi"
import { describeError, isApiRequestError } from "@/lib/apiErrors"
import type { Category } from "@/app/types/category"
import type {
  AdminCatalogProduct,
  CatalogAvailability,
  CatalogStatus,
  CatalogVariantInput,
  CreateCatalogProductBody,
} from "@/app/types/catalog"

interface VariantRow {
  key: string
  sku: string
  size: string
  color: string
  images: string
  price: string
}

const MAX_IMAGES = 10
const MAX_TAGS = 20
const MAX_VARIANTS = 100

let rowCounter = 0
const newRow = (partial: Partial<VariantRow> = {}): VariantRow => ({
  key: `row-${++rowCounter}`,
  sku: "",
  size: "",
  color: "",
  images: "",
  price: "",
  ...partial,
})

const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value)
const splitList = (value: string) =>
  value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)

export default function CatalogProductEditor({ slug }: { slug?: string }) {
  const router = useRouter()
  const { toast } = useToast()
  const isEdit = Boolean(slug)

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState("")
  const [saving, setSaving] = useState(false)
  const [statusBusy, setStatusBusy] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  const [product, setProduct] = useState<AdminCatalogProduct | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [price, setPrice] = useState("")
  const [availability, setAvailability] = useState<CatalogAvailability>("available")
  const [initialStatus, setInitialStatus] = useState<"draft" | "published">("draft")
  const [images, setImages] = useState<string[]>([])
  const [imageInput, setImageInput] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [variants, setVariants] = useState<VariantRow[]>([])

  useEffect(() => {
    adminApi
      .listCategories("product")
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    adminCatalogApi
      .get(slug)
      .then((data) => {
        if (cancelled) return
        applyProduct(data)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(describeError(err, "Failed to load product"))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  function applyProduct(data: AdminCatalogProduct) {
    setProduct(data)
    setName(data.name)
    setDescription(data.description ?? "")
    setCategoryId(data.category?.id ?? "")
    setPrice(String(data.wholesalePrice))
    setAvailability(data.availability)
    setImages(data.images ?? [])
    setTags(data.tags ?? [])
    setVariants(
      (data.variants ?? []).map((variant) =>
        newRow({
          sku: variant.sku ?? "",
          size: variant.size ?? "",
          color: variant.color ?? "",
          images: (variant.images ?? []).join(", "),
          // The API returns the resolved price. Only keep it as an override
          // when it differs from the product price.
          price:
            variant.wholesalePrice !== data.wholesalePrice
              ? String(variant.wholesalePrice)
              : "",
        })
      )
    )
  }

  const categoryMissing = useMemo(
    () => isEdit && !!product && !product.category,
    [isEdit, product]
  )

  const addImage = () => {
    const url = imageInput.trim()
    if (!url) return
    if (!isHttpUrl(url)) return setErrors(["Image URLs must start with http:// or https://"])
    if (images.length >= MAX_IMAGES) return setErrors([`At most ${MAX_IMAGES} images`])
    setErrors([])
    setImages((current) => [...current, url])
    setImageInput("")
  }

  const addTag = () => {
    const tag = tagInput.trim()
    if (!tag) return
    if (tag.length > 50) return setErrors(["Each tag can be at most 50 characters"])
    if (tags.length >= MAX_TAGS) return setErrors([`At most ${MAX_TAGS} tags`])
    if (!tags.includes(tag)) setTags((current) => [...current, tag])
    setErrors([])
    setTagInput("")
  }

  const updateRow = (key: string, patch: Partial<VariantRow>) =>
    setVariants((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)))

  const buildBody = (): CreateCatalogProductBody | null => {
    const problems: string[] = []
    const trimmedName = name.trim()
    if (!trimmedName) problems.push("Name is required")
    else if (trimmedName.length > 200) problems.push("Name can be at most 200 characters")
    if (description.length > 2000) problems.push("Description can be at most 2000 characters")
    if (!categoryId) problems.push("Choose a product category")

    const basePrice = Number(price)
    if (!price.trim() || !Number.isFinite(basePrice) || basePrice <= 0) {
      problems.push("Wholesale price must be greater than 0")
    }

    const variantInputs: CatalogVariantInput[] = []
    const seenSkus = new Set<string>()
    variants.forEach((row, index) => {
      const sku = row.sku.trim()
      const size = row.size.trim()
      const color = row.color.trim()
      const imageList = splitList(row.images)
      const priceText = row.price.trim()
      const blank = !sku && !size && !color && imageList.length === 0 && !priceText
      if (blank) return

      const label = `Variant ${index + 1}`
      if (!sku && !size && !color) problems.push(`${label}: add a SKU, size, or color`)
      if (sku.length > 100) problems.push(`${label}: SKU can be at most 100 characters`)
      if (size.length > 50) problems.push(`${label}: size can be at most 50 characters`)
      if (color.length > 50) problems.push(`${label}: color can be at most 50 characters`)
      if (sku) {
        const lower = sku.toLowerCase()
        if (seenSkus.has(lower)) problems.push(`${label}: SKU "${sku}" is used twice`)
        seenSkus.add(lower)
      }
      if (imageList.length > MAX_IMAGES || imageList.some((url) => !isHttpUrl(url))) {
        problems.push(`${label}: images must be http(s) URLs, at most ${MAX_IMAGES}`)
      }
      let variantPrice: number | undefined
      if (priceText) {
        variantPrice = Number(priceText)
        if (!Number.isFinite(variantPrice) || variantPrice <= 0) {
          problems.push(`${label}: price must be greater than 0`)
        }
      }
      variantInputs.push({
        ...(sku ? { sku } : {}),
        ...(size ? { size } : {}),
        ...(color ? { color } : {}),
        images: imageList,
        ...(variantPrice !== undefined && variantPrice > 0
          ? { wholesalePrice: variantPrice }
          : {}),
      })
    })
    if (variantInputs.length > MAX_VARIANTS) problems.push(`At most ${MAX_VARIANTS} variants`)

    setErrors(problems)
    if (problems.length > 0) return null

    return {
      name: trimmedName,
      description: description.trim(),
      categoryId,
      images,
      tags,
      variants: variantInputs,
      wholesalePrice: basePrice,
      currency: "NGN",
      availability,
      ...(isEdit ? {} : { status: initialStatus }),
    }
  }

  const save = async () => {
    const body = buildBody()
    if (!body) return

    setSaving(true)
    try {
      if (slug) {
        // `status` is changed through its own endpoint, never on update.
        const updateBody: Partial<CreateCatalogProductBody> = { ...body }
        delete updateBody.status
        const updated = await adminCatalogApi.update(slug, updateBody)
        applyProduct(updated)
        toast({ title: "Product saved", description: updated.name, variant: "success" })
      } else {
        const created = await adminCatalogApi.create(body)
        toast({ title: "Product created", description: created.name, variant: "success" })
        router.replace(`/admin/catalog/${encodeURIComponent(created.id)}`)
      }
    } catch (err) {
      if (isApiRequestError(err)) {
        const list =
          err.fieldErrors.length > 0
            ? err.fieldErrors.map((item) => `${item.field}: ${item.message}`)
            : [err.message]
        setErrors(list)
      } else {
        setErrors([describeError(err)])
      }
      window.scrollTo({ top: 0, behavior: "smooth" })
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (status: CatalogStatus) => {
    if (!slug) return
    setStatusBusy(true)
    try {
      const updated = await adminCatalogApi.setStatus(slug, status)
      setProduct((current) => (current ? { ...current, ...updated } : updated))
      toast({
        title:
          status === "published"
            ? "Product published"
            : status === "archived"
              ? "Product archived"
              : "Product moved to draft",
        variant: "success",
      })
    } catch (err) {
      toast({ title: "Status change failed", description: describeError(err), variant: "destructive" })
    } finally {
      setStatusBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/catalog">
            <ArrowLeft className="mr-2 size-4" /> Back to catalog
          </Link>
        </Button>
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {loadError}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/admin/catalog">
              <ArrowLeft className="mr-2 size-4" /> Catalog
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">{isEdit ? product?.name : "New catalog product"}</h2>
            {product ? (
              <Badge className="capitalize" variant="outline">
                {product.status}
              </Badge>
            ) : null}
          </div>
          {product ? (
            <p className="text-xs text-muted-foreground">Public id: {product.id}</p>
          ) : null}
        </div>
        {product ? (
          <div className="flex flex-wrap gap-2">
            {product.status !== "published" ? (
              <Button
                variant="outline"
                size="sm"
                disabled={statusBusy}
                onClick={() => void changeStatus("published")}
              >
                Publish
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={statusBusy}
                onClick={() => void changeStatus("draft")}
              >
                Unpublish
              </Button>
            )}
            {product.status !== "archived" ? (
              <Button
                variant="outline"
                size="sm"
                disabled={statusBusy}
                onClick={() => void changeStatus("archived")}
              >
                Archive
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {categoryMissing ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          This product&rsquo;s category was deleted. Choose a new category before saving or
          publishing.
        </div>
      ) : null}

      {errors.length > 0 ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <ul className="list-disc space-y-1 pl-4">
            {errors.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h3 className="text-base font-semibold">Details</h3>
        <div className="space-y-2">
          <Label htmlFor="catalog-name">Name</Label>
          <Input
            id="catalog-name"
            value={name}
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="catalog-description">Description</Label>
          <Textarea
            id="catalog-description"
            rows={4}
            value={description}
            maxLength={2000}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a product category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Product categories only. Manage them under{" "}
              <Link href="/admin/categories" className="underline">
                Categories
              </Link>
              .
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="catalog-price">Wholesale price (NGN)</Label>
            <Input
              id="catalog-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Default price. Variants without their own price use this.
            </p>
          </div>
          <div className="space-y-2">
            <Label>Availability</Label>
            <Select
              value={availability}
              onValueChange={(value) => setAvailability(value as CatalogAvailability)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="unavailable">Unavailable (temporarily out of stock)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!isEdit ? (
            <div className="space-y-2">
              <Label>Initial status</Label>
              <Select
                value={initialStatus}
                onValueChange={(value) => setInitialStatus(value as "draft" | "published")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft (hidden from the API)</SelectItem>
                  <SelectItem value="published">Published (visible to API consumers)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div>
          <h3 className="text-base font-semibold">Images</h3>
          <p className="text-xs text-muted-foreground">
            Image URLs only (up to {MAX_IMAGES}). Host the image first, for example on Cloudinary.
          </p>
        </div>
        <div className="flex gap-2">
          <Input
            value={imageInput}
            placeholder="https://cdn.example.com/photo.jpg"
            onChange={(event) => setImageInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                addImage()
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addImage}>
            Add
          </Button>
        </div>
        {images.length > 0 ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {images.map((url, index) => (
              <div key={`${url}-${index}`} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="aspect-square w-full rounded-md border object-cover" />
                <button
                  type="button"
                  aria-label="Remove image"
                  className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow"
                  onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div>
          <h3 className="text-base font-semibold">Tags</h3>
          <p className="text-xs text-muted-foreground">Up to {MAX_TAGS} tags.</p>
        </div>
        <div className="flex gap-2">
          <Input
            value={tagInput}
            maxLength={50}
            placeholder="e.g. apparel"
            onChange={(event) => setTagInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault()
                addTag()
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addTag}>
            Add
          </Button>
        </div>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1">
                {tag}
                <button
                  type="button"
                  aria-label={`Remove ${tag}`}
                  onClick={() => setTags((current) => current.filter((item) => item !== tag))}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Variants</h3>
            <p className="text-xs text-muted-foreground">
              Optional. Each variant needs a SKU, size, or color. SKUs are unique across the whole
              catalog. Leave the price empty to use the product price. Saving replaces the whole
              variant list.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={variants.length >= MAX_VARIANTS}
            onClick={() => setVariants((current) => [...current, newRow()])}
          >
            <Plus className="mr-1 size-4" /> Add variant
          </Button>
        </div>

        {variants.length === 0 ? (
          <p className="text-sm text-muted-foreground">No variants. This is a simple product.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="pb-2 pr-2 font-medium">SKU</th>
                  <th className="pb-2 pr-2 font-medium">Size</th>
                  <th className="pb-2 pr-2 font-medium">Color</th>
                  <th className="pb-2 pr-2 font-medium">Price (NGN)</th>
                  <th className="pb-2 pr-2 font-medium">Image URLs (comma separated)</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {variants.map((row) => (
                  <tr key={row.key} className="align-top">
                    <td className="py-1 pr-2">
                      <Input
                        value={row.sku}
                        maxLength={100}
                        onChange={(event) => updateRow(row.key, { sku: event.target.value })}
                      />
                    </td>
                    <td className="py-1 pr-2">
                      <Input
                        value={row.size}
                        maxLength={50}
                        className="w-24"
                        onChange={(event) => updateRow(row.key, { size: event.target.value })}
                      />
                    </td>
                    <td className="py-1 pr-2">
                      <Input
                        value={row.color}
                        maxLength={50}
                        className="w-28"
                        onChange={(event) => updateRow(row.key, { color: event.target.value })}
                      />
                    </td>
                    <td className="py-1 pr-2">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-28"
                        placeholder={price || "Default"}
                        value={row.price}
                        onChange={(event) => updateRow(row.key, { price: event.target.value })}
                      />
                    </td>
                    <td className="py-1 pr-2">
                      <Input
                        value={row.images}
                        onChange={(event) => updateRow(row.key, { images: event.target.value })}
                      />
                    </td>
                    <td className="py-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Remove variant"
                        onClick={() =>
                          setVariants((current) => current.filter((item) => item.key !== row.key))
                        }
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-2 pb-6">
        <Button asChild variant="outline">
          <Link href="/admin/catalog">Cancel</Link>
        </Button>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? "Saving..." : isEdit ? "Save changes" : "Create product"}
        </Button>
      </div>
    </div>
  )
}
