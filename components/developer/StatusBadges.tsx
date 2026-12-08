import { Badge } from "@/components/ui/badge"
import type { ApiKeyStatus, ApplicationStatus } from "@/app/types/apiAccess"

const KEY_STYLES: Record<ApiKeyStatus, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  expired: "bg-muted text-muted-foreground",
  revoked: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
}

const APPLICATION_STYLES: Record<ApplicationStatus, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  suspended: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
}

export function KeyStatusBadge({ status }: { status: ApiKeyStatus }) {
  return <Badge className={`capitalize ${KEY_STYLES[status] ?? ""}`}>{status}</Badge>
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <Badge className={`capitalize ${APPLICATION_STYLES[status] ?? ""}`}>{status}</Badge>
  )
}

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  })
}

/** Approximate relative time, e.g. "~5 min ago". */
export function formatRelative(value: string | null | undefined): string {
  if (!value) return "Never"
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return "—"
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60_000))
  if (minutes < 5) return "Just now"
  if (minutes < 60) return `~${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `~${hours} h ago`
  return formatDate(value)
}
