"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNaira } from "@/lib/currency"
import { vendorCatalogApi } from "@/lib/vendorCatalogApi"
import { describeError, isApiRequestError } from "@/lib/apiErrors"
import type { CatalogProduct } from "@/app/types/catalog"
import { wholesalePriceLabel } from "./price"

function variantLabel(variant: CatalogProduct["variants"][number]): string {
  return [variant.size, variant.color].filter(Boolean).join(" · ") || "Default"
}

export default function VendorCatalogProduct({ productId }: { productId: string }) {
  const [product, setProduct] = useState<CatalogProduct | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    let cancelled = false
    vendorCatalogApi
      .get(productId)
      .then((data) => {
        if (!cancelled) setProduct(data)
      })
      .catch((err) => {
        if (cancelled) return
        setError({
          message: describeError(err, "Failed to load product"),
          notFound: isApiRequestError(err) && err.status === 404,
        })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [productId])

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/catalog">
            <ArrowLeft className="mr-2 size-4" /> Back to catalog
          </Link>
        </Button>
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error?.notFound
            ? "This product is no longer published. It may have been archived."
            : error?.message || "Something went wrong."}
        </div>
      </div>
    )
  }

  const images = product.images.length > 0 ? product.images : []
  const shown = images[activeImage] ?? images[0]

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/dashboard/catalog">
          <ArrowLeft className="mr-2 size-4" /> Catalog
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown}
              alt={product.name}
              className="aspect-square w-full rounded-xl border object-cover"
            />
          ) : (
            <div className="aspect-square w-full rounded-xl border bg-muted" />
          )}
          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`shrink-0 overflow-hidden rounded-md border ${
                    index === activeImage ? "ring-2 ring-foreground" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="size-16 object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold">{product.name}</h2>
              {product.availability === "unavailable" ? (
                <Badge variant="outline">Unavailable</Badge>
              ) : (
                <Badge className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                  Available
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {product.category?.name ?? "No category"}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Wholesale price</p>
            <p className="text-xl font-semibold">{wholesalePriceLabel(product)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              This is the wholesale price. You set your own selling price when you add the product
              to a storefront.
            </p>
          </div>

          {product.description ? (
            <p className="whitespace-pre-line text-sm leading-relaxed">{product.description}</p>
          ) : null}

          {product.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {product.variants.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-base font-semibold">Variants</h3>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Variant</th>
                  <th className="px-3 py-2 font-medium">SKU</th>
                  <th className="px-3 py-2 font-medium">Wholesale price</th>
                </tr>
              </thead>
              <tbody>
                {product.variants.map((variant, index) => (
                  <tr key={`${variant.sku ?? index}`} className="border-b last:border-0">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        {variant.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={variant.images[0]}
                            alt=""
                            className="size-8 rounded border object-cover"
                          />
                        ) : null}
                        {variantLabel(variant)}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{variant.sku || "—"}</td>
                    <td className="px-3 py-2">{formatNaira(variant.wholesalePrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  )
}
