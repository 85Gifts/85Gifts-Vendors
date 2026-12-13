"use client"

import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CanonicalStatusBadge,
  ProviderStatusBadge,
} from "@/components/admin/OrderStatusBadges"
import { formatDateTime } from "@/lib/formatTime"
import type { LogisticsTrack } from "@/app/types/adminOrder"

function proofOfDeliveryUrl(value?: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString()
  } catch {
    return null
  }
  return null
}

export function OrderTrackingPanel({
  track,
  loading,
  error,
  platformOrder,
  onRefresh,
}: {
  track: LogisticsTrack | null
  loading: boolean
  error: string
  platformOrder?: boolean
  onRefresh: () => void
}) {
  const proofUrl = proofOfDeliveryUrl(track?.order?.proofOfDelivery)

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h3 className="font-medium">Fez tracking</h3>
          <p className="text-sm text-muted-foreground">
            {platformOrder
              ? "Refresh to pull the latest Fez status. On a platform order, that can mark it shipped or delivered and pay the vendor's margin once. Webhooks are not connected."
              : "Refresh to pull the latest Fez status. This does not change fulfillment for orders the vendor ships. Webhooks are not connected."}
          </p>
          {track && (
            <div className="flex flex-wrap items-center gap-2">
              <ProviderStatusBadge status={track.providerStatus} />
              <CanonicalStatusBadge status={track.status} />
            </div>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          {track ? "Refresh track" : "Track"}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {track?.syncError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Fez status was read, but the order was not updated: {track.syncError}.
          Refresh to retry the margin credit.
        </div>
      )}

      {loading && !track ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : track && track.history.length > 0 ? (
        <ol>
          {track.history.map((entry, index) => (
            <li
              key={`${entry.at}-${entry.status}-${index}`}
              className="relative pb-4 pl-4 last:pb-0"
            >
              <span className="absolute top-1.5 left-0 size-2 rounded-full bg-sky-600 dark:bg-sky-400" />
              {index < track.history.length - 1 && (
                <span className="absolute top-3 bottom-0 left-[3px] w-px bg-border" />
              )}
              <p className="text-sm font-medium">{entry.status}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(entry.at)}
              </p>
              {entry.description && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {entry.description}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : track ? (
        <p className="text-sm text-muted-foreground">
          Fez has not sent any tracking events yet.
        </p>
      ) : null}

      {proofUrl && (
        <p className="text-sm">
          <a
            href={proofUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium underline underline-offset-4"
          >
            Proof of delivery
          </a>
        </p>
      )}
    </section>
  )
}
