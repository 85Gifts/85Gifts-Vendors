"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { adminApi } from "@/lib/adminApi"
import { formatNaira } from "@/lib/currency"
import type { AdminOrder, OrderFulfillmentStatus } from "@/app/types/adminOrder"

type PlatformStatus = Extract<
  OrderFulfillmentStatus,
  "processing" | "shipped" | "delivered" | "cancelled"
>

const FORWARD: Record<string, PlatformStatus[]> = {
  pending: ["processing", "shipped", "delivered", "cancelled"],
  processing: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
}

const LABELS: Record<PlatformStatus, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

export function PlatformFulfillmentCard({
  order,
  onUpdated,
}: {
  order: AdminOrder
  onUpdated: (order: AdminOrder) => void
}) {
  const { toast } = useToast()
  const options = FORWARD[order.fulfillmentStatus] ?? []
  const [status, setStatus] = useState<PlatformStatus>(options[0] ?? "delivered")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    setStatus(FORWARD[order.fulfillmentStatus]?.[0] ?? "delivered")
    setError("")
  }, [order._id, order.fulfillmentStatus])

  if (order.fulfilledBy !== "platform") return null

  const margin = order.catalogEconomics?.vendorMargin
  const wholesale = order.catalogEconomics?.wholesaleTotal
  const creditedAmount =
    order.earnings?.netCredited ?? order.earnings?.grossAmount ?? margin
  const retryDelivery =
    order.fulfillmentStatus === "delivered" && order.earningsCredited !== true

  const apply = async (next: PlatformStatus) => {
    setSaving(true)
    setError("")
    try {
      const updated = await adminApi.updateFulfillment(order._id, next)
      onUpdated(updated)
      toast({
        title:
          next === "delivered"
            ? order.earningsCredited
              ? "Delivery confirmed"
              : "Vendor margin credited"
            : "Fulfillment updated",
        description:
          next === "cancelled"
            ? "The shopper is not refunded automatically."
            : undefined,
        variant: "success",
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this order.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div>
        <h3 className="text-sm font-medium">Platform order</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          85Gifts ships this catalog order. The vendor is paid their margin
          once, when it is delivered. No extra fee is taken.
        </p>
      </div>

      {typeof margin === "number" && (
        <div className="space-y-1 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Vendor margin</span>
            <span>
              {formatNaira(margin)}
              {order.fulfillmentStatus === "cancelled"
                ? " · not paid"
                : order.earningsCredited
                  ? " · paid"
                  : " · pending delivery"}
            </span>
          </div>
          {typeof wholesale === "number" && (
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Platform share</span>
              <span>{formatNaira(wholesale)}</span>
            </div>
          )}
          {order.earningsCredited && typeof creditedAmount === "number" && (
            <p className="text-xs text-muted-foreground">
              Credited {formatNaira(creditedAmount)}.
            </p>
          )}
        </div>
      )}

      {retryDelivery && (
        <div className="space-y-2">
          <p className="text-sm text-destructive">
            This order is delivered, but the margin credit has not completed.
            Marking it delivered again retries the credit and does not pay twice.
          </p>
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={() => void apply("delivered")}
          >
            {saving ? "Retrying…" : "Retry margin credit"}
          </Button>
        </div>
      )}

      {order.fulfillmentStatus === "cancelled" && (
        <p className="text-sm text-muted-foreground">
          Cancelled platform orders are not refunded here. Refund the shopper
          in Paystack. The vendor margin was not paid.
        </p>
      )}

      {options.length > 0 && (
        <div className="space-y-2">
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as PlatformStatus)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Update status" />
            </SelectTrigger>
            <SelectContent>
              {options.map((value) => (
                <SelectItem key={value} value={value}>
                  {LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {status === "cancelled" && (
            <p className="text-xs text-muted-foreground">
              Cancelling does not refund the shopper. Refund the payment in
              Paystack.
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={saving}
            onClick={() => void apply(status)}
          >
            {saving ? "Saving…" : "Update fulfillment"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </section>
  )
}
