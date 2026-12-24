"use client"

import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { LatestShipmentSummary } from "@/app/types/adminOrder"

const PAYMENT_STYLES: Record<string, string> = {
  paid: "text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-950",
  pending: "text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950",
  failed: "text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-950",
  cancelled: "text-muted-foreground bg-muted",
  refunded: "text-muted-foreground bg-muted",
}

const CANONICAL_STYLES: Record<string, string> = {
  delivered: "text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-950",
  in_transit: "text-sky-700 bg-sky-100 dark:text-sky-300 dark:bg-sky-950",
  pickup_pending: "text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950",
  returned: "text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950",
  failed: "text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-950",
  cancelled: "text-muted-foreground bg-muted",
  created: "text-muted-foreground bg-muted",
  quoted: "text-muted-foreground bg-muted",
}

const FULFILLMENT_STYLES: Record<string, string> = {
  pending: "text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950",
  processing: "text-sky-700 bg-sky-100 dark:text-sky-300 dark:bg-sky-950",
  shipped: "text-indigo-700 bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950",
  delivered: "text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-950",
  cancelled: "text-muted-foreground bg-muted",
}

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function StatusBadge({
  status,
  styles,
}: {
  status: string
  styles: Record<string, string>
}) {
  return (
    <Badge
      variant="outline"
      className={`border-transparent ${styles[status] ?? "text-muted-foreground bg-muted"}`}
    >
      {formatStatusLabel(status)}
    </Badge>
  )
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} styles={PAYMENT_STYLES} />
}

export function FulfillmentStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} styles={FULFILLMENT_STYLES} />
}

export function CanonicalStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} styles={CANONICAL_STYLES} />
}

export function ProviderStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className="border-transparent bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"
    >
      {status}
    </Badge>
  )
}

export function FulfilledByBadge({
  fulfilledBy,
}: {
  fulfilledBy?: string
}) {
  if (fulfilledBy !== "platform") return null
  return (
    <Badge
      variant="outline"
      className="border-transparent bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
    >
      Platform
    </Badge>
  )
}

export function LogisticsStatusBadge({
  shipment,
}: {
  shipment?: LatestShipmentSummary | null
}) {
  if (shipment?.status === "created" && shipment.externalId) {
    return (
      <Badge
        variant="outline"
        className="border-transparent bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
      >
        Fez: {shipment.externalId}
      </Badge>
    )
  }

  if (shipment?.status === "failed") {
    const badge = (
      <Badge
        variant="outline"
        className="border-transparent bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
      >
        Dispatch failed
      </Badge>
    )
    if (!shipment.lastError) return badge
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">{badge}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-left">
          {shipment.lastError}
        </TooltipContent>
      </Tooltip>
    )
  }

  if (!shipment) {
    return (
      <Badge
        variant="outline"
        className="border-transparent bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
      >
        Not dispatched
      </Badge>
    )
  }

  return (
    <Badge variant="outline" className="border-transparent text-muted-foreground bg-muted">
      {formatStatusLabel(shipment.status)}
    </Badge>
  )
}
