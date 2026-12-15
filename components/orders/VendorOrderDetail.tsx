"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadges"
import { useToast } from "@/components/ui/use-toast"
import { describeError } from "@/lib/apiErrors"
import { formatNaira } from "@/lib/currency"
import { formatDateTime } from "@/lib/formatTime"
import { vendorOrdersApi } from "@/lib/vendorOrdersApi"
import {
  orderShipper,
  isApiOrder,
  orderSourceLabel,
  type VendorOrder,
  type VendorOrderFulfillmentStatus,
} from "@/app/types/vendorOrder"

const STATUSES: VendorOrderFulfillmentStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

const STATUS_LABELS: Record<VendorOrderFulfillmentStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

function addressLine(order: VendorOrder): string {
  const address = order.deliveryAddress
  if (!address) return "No delivery address."
  const parts = [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.country,
    address.postalCode,
  ].filter(Boolean)
  return parts.length ? parts.join(", ") : "No delivery address."
}

export default function VendorOrderDetail({ orderId }: { orderId: string }) {
  const { toast } = useToast()
  const [order, setOrder] = useState<VendorOrder | null>(null)
  const [siblings, setSiblings] = useState<VendorOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [status, setStatus] = useState<VendorOrderFulfillmentStatus>("pending")
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const statusRef = useRef(status)
  const serverStatusRef = useRef<VendorOrderFulfillmentStatus | null>(null)
  statusRef.current = status

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError("")
    try {
      const next = await vendorOrdersApi.get(orderId)
      const keepDraft =
        silent &&
        serverStatusRef.current !== null &&
        statusRef.current !== serverStatusRef.current
      serverStatusRef.current = next.fulfillmentStatus
      setOrder(next)
      if (!keepDraft) setStatus(next.fulfillmentStatus)
      if (next.checkoutReference && next.customer?.email) {
        try {
          const page = await vendorOrdersApi.list({
            search: next.customer.email,
            limit: 20,
          })
          setSiblings(
            (page.orders ?? []).filter(
              (item) =>
                item.checkoutReference === next.checkoutReference &&
                item._id !== next._id
            )
          )
        } catch {
          setSiblings([])
        }
      } else {
        setSiblings([])
      }
    } catch (err) {
      if (!silent) setOrder(null)
      setError(describeError(err, "Could not load this order."))
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") void load(true)
    }
    document.addEventListener("visibilitychange", onFocus)
    return () => document.removeEventListener("visibilitychange", onFocus)
  }, [load])

  const saveStatus = async () => {
    if (!order || status === order.fulfillmentStatus) return
    setSaving(true)
    setSaveError("")
    try {
      const updated = await vendorOrdersApi.updateFulfillment(order._id, status)
      setOrder(updated)
      setStatus(updated.fulfillmentStatus)
      serverStatusRef.current = updated.fulfillmentStatus
      toast({ title: "Fulfillment updated", variant: "success" })
    } catch (err) {
      setSaveError(describeError(err, "Could not update this order."))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/orders">
            <ArrowLeft className="size-4" />
            Orders
          </Link>
        </Button>
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error || "Could not load this order."}
        </div>
      </div>
    )
  }

  const platform = orderShipper(order) === "platform"
  const apiOrder = isApiOrder(order)
  const canUpdate = !platform && order.paymentStatus === "paid"

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" asChild>
          <Link href="/dashboard/orders" aria-label="Back to orders">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h2 className="text-base font-semibold sm:text-lg">{order.orderReference}</h2>
          <p className="truncate text-sm text-muted-foreground">
            {orderSourceLabel(order)}
            {order.externalReference ? ` · ${order.externalReference}` : ""}
            {order.checkoutReference ? ` · ${order.checkoutReference}` : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <PaymentStatusBadge status={order.paymentStatus} />
        <FulfillmentStatusBadge status={order.fulfillmentStatus} />
        {platform && <Badge variant="secondary">Fulfilled by 85gifts</Badge>}
        {apiOrder && <Badge variant="outline">API</Badge>}
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <section className="space-y-3 rounded-lg border p-4">
            <h3 className="font-medium">Customer</h3>
            <p className="text-sm">{order.customer?.name}</p>
            <p className="text-sm text-muted-foreground">{order.customer?.email}</p>
            {order.customer?.phone && (
              <p className="text-sm text-muted-foreground">{order.customer.phone}</p>
            )}
            <p className="text-sm">{addressLine(order)}</p>
            {order.paidAt && (
              <p className="text-xs text-muted-foreground">
                Paid {formatDateTime(order.paidAt)}
              </p>
            )}
          </section>

          <section className="space-y-3 rounded-lg border p-4">
            <h3 className="font-medium">Items</h3>
            <ul className="space-y-3">
              {(order.items ?? []).map((item, index) => (
                <li key={`${item.productId ?? item.catalogProductId ?? index}`} className="flex justify-between gap-3 text-sm">
                  <div className="flex min-w-0 gap-3">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt=""
                        className="size-12 shrink-0 rounded-md object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                    <p className="font-medium">
                      {item.quantity}× {item.name}
                      {item.variantLabel ? ` (${item.variantLabel})` : ""}
                    </p>
                    {platform && typeof item.wholesaleUnitPrice === "number" && (
                      <p className="text-xs text-muted-foreground">
                        Wholesale {formatNaira(item.wholesaleUnitPrice)} each
                      </p>
                    )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p>{formatNaira(item.totalPrice)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatNaira(item.unitPrice)} each
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t pt-3 text-sm font-medium">
              <span>{apiOrder ? "Wallet charged" : "Shopper paid"}</span>
              <span>{formatNaira(order.totalAmount)}</span>
            </div>
          </section>

          {siblings.length > 0 && (
            <section className="space-y-2 rounded-lg border p-4">
              <h3 className="font-medium">Placed together</h3>
              <ul className="space-y-1 text-sm">
                {siblings.map((sibling) => (
                  <li key={sibling._id}>
                    <Link
                      href={`/dashboard/orders/${sibling._id}`}
                      className="underline underline-offset-4"
                    >
                      {sibling.orderReference}
                    </Link>
                    <span className="text-muted-foreground">
                      {" "}
                      · {orderShipper(sibling) === "platform" ? "85gifts" : "You"} ·{" "}
                      {formatNaira(sibling.totalAmount)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          {apiOrder ? (
            <section className="space-y-2 rounded-lg border p-4 text-sm">
              <h3 className="font-medium">Wallet</h3>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Wholesale charged</span>
                <span>{formatNaira(order.walletPayment?.amount ?? order.totalAmount)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {order.paymentStatus === "refunded"
                  ? "Refunded to your funded wallet balance."
                  : "Paid from your funded balance when the order was placed. Delivery does not credit a margin. Cancel it from your integration while it is still pending to get the refund."}
              </p>
            </section>
          ) : platform && order.catalogEconomics ? (
            <section className="space-y-2 rounded-lg border p-4 text-sm">
              <h3 className="font-medium">Your earnings</h3>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Shopper paid</span>
                <span>{formatNaira(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Wholesale</span>
                <span>{formatNaira(order.catalogEconomics.wholesaleTotal)}</span>
              </div>
              <div className="flex justify-between gap-3 font-medium">
                <span>Your margin</span>
                <span>{formatNaira(order.catalogEconomics.vendorMargin)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {order.fulfillmentStatus === "cancelled"
                  ? "Cancelled platform orders are not paid."
                  : order.earningsCredited
                    ? `Paid ${formatNaira(order.earnings?.netCredited ?? order.catalogEconomics.vendorMargin)}.`
                    : "Pending until 85gifts marks this order delivered."}
              </p>
            </section>
          ) : null}

          <section className="space-y-3 rounded-lg border p-4">
            <h3 className="font-medium">Fulfillment</h3>
            {canUpdate ? (
              <>
                <Select
                  value={status}
                  onValueChange={(value) =>
                    setStatus(value as VendorOrderFulfillmentStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {STATUS_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {status === "cancelled" && (
                  <p className="text-xs text-muted-foreground">
                    Cancelling does not refund the shopper or reverse earnings
                    already paid at checkout.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Courier dispatch is handled by 85gifts. Updating the status
                  does not notify the shopper.
                </p>
                {saveError && <p className="text-sm text-destructive">{saveError}</p>}
                <Button
                  type="button"
                  className="w-full"
                  disabled={saving || status === order.fulfillmentStatus}
                  onClick={() => void saveStatus()}
                >
                  {saving ? "Saving…" : "Update status"}
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {apiOrder
                  ? order.paymentStatus === "refunded"
                    ? "Cancelled. The wholesale amount was refunded to your wallet."
                    : "Fulfilled by 85gifts. Cancel it from your integration while it is still pending, and the wholesale amount is refunded to your wallet."
                  : platform
                    ? "Fulfilled by 85gifts. You cannot change this status."
                    : "Status can be updated after the shopper pays."}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
