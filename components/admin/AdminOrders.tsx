"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  FulfilledByBadge,
  FulfillmentStatusBadge,
  LogisticsStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadges"
import { adminApi } from "@/lib/adminApi"
import { formatNaira } from "@/lib/currency"
import { formatDateTime, formatRelativeTime } from "@/lib/formatTime"
import type {
  AdminOrderListItem,
  FulfilledBy,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from "@/app/types/adminOrder"

const PAGE_SIZE = 20

function sourceLabel(order: { channel?: string; storefrontName?: string }) {
  return order.channel === "api" ? "API" : order.storefrontName || "—"
}

const PAYMENT_FILTERS: Array<OrderPaymentStatus | "all"> = [
  "all",
  "paid",
  "pending",
  "failed",
  "cancelled",
  "refunded",
]

const SHIPPER_FILTERS: Array<FulfilledBy | "all"> = ["all", "platform", "vendor"]

const FULFILLMENT_FILTERS: Array<OrderFulfillmentStatus | "all"> = [
  "all",
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

function filterLabel(value: string, allLabel: string): string {
  if (value === "all") return allLabel
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    pages: 1,
  })
  const [queue, setQueue] = useState<"needs" | "all">("needs")
  const [draftSearch, setDraftSearch] = useState("")
  const [search, setSearch] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentStatus | "all">(
    "all"
  )
  const [fulfillmentStatus, setFulfillmentStatus] = useState<
    OrderFulfillmentStatus | "all"
  >("all")
  const [fulfilledBy, setFulfilledBy] = useState<FulfilledBy | "all">("all")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await adminApi.listOrders({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        paymentStatus:
          queue === "needs"
            ? "paid"
            : paymentStatus === "all"
              ? undefined
              : paymentStatus,
        fulfillmentStatus:
          fulfillmentStatus === "all" ? undefined : fulfillmentStatus,
        needsLogistics: queue === "needs" ? true : undefined,
        fulfilledBy: fulfilledBy === "all" ? undefined : fulfilledBy,
      })
      setOrders(result.items)
      setPagination(result.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.")
    } finally {
      setLoading(false)
    }
  }, [page, search, queue, paymentStatus, fulfillmentStatus, fulfilledBy])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const applySearch = () => {
    setPage(1)
    setSearch(draftSearch.trim())
  }

  const changeQueue = (value: string) => {
    setPage(1)
    setQueue(value as "needs" | "all")
  }

  const emptyMessage =
    queue === "needs"
      ? "No paid orders are waiting for dispatch."
      : "No orders match these filters."

  const renderAction = (order: AdminOrderListItem) => (
    <Button size="sm" variant={order.canDispatch ? "default" : "outline"} asChild>
      <Link href={`/admin/orders/${order._id}`}>
        {order.canDispatch ? "Dispatch" : "View"}
      </Link>
    </Button>
  )

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold sm:text-lg">Orders</h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Paid storefront and API orders stay here until you dispatch Fez.
            Delivery is free for the customer. The platform pays Fez. API
            orders are already paid from the vendor&apos;s wallet.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          className="shrink-0 self-start"
          aria-label="Refresh orders"
          onClick={fetchOrders}
          disabled={loading}
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <Tabs value={queue} onValueChange={changeQueue}>
        <TabsList>
          <TabsTrigger value="needs">Needs dispatch</TabsTrigger>
          <TabsTrigger value="all">All orders</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && applySearch()}
            placeholder="Order, customer, or storefront"
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={applySearch}>
          Search
        </Button>
        {queue === "all" && (
          <Select
            value={paymentStatus}
            onValueChange={(value) => {
              setPage(1)
              setPaymentStatus(value as OrderPaymentStatus | "all")
            }}
          >
            <SelectTrigger className="w-full lg:w-44">
              <SelectValue placeholder="Payment" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_FILTERS.map((value) => (
                <SelectItem key={value} value={value}>
                  {filterLabel(value, "All payments")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={fulfilledBy}
          onValueChange={(value) => {
            setPage(1)
            setFulfilledBy(value as FulfilledBy | "all")
          }}
        >
          <SelectTrigger className="w-full lg:w-40">
            <SelectValue placeholder="Shipper" />
          </SelectTrigger>
          <SelectContent>
            {SHIPPER_FILTERS.map((value) => (
              <SelectItem key={value} value={value}>
                {value === "all"
                  ? "All shippers"
                  : value === "platform"
                    ? "Platform"
                    : "Vendor"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={fulfillmentStatus}
          onValueChange={(value) => {
            setPage(1)
            setFulfillmentStatus(value as OrderFulfillmentStatus | "all")
          }}
        >
          <SelectTrigger className="w-full lg:w-44">
            <SelectValue placeholder="Fulfillment" />
          </SelectTrigger>
          <SelectContent>
            {FULFILLMENT_FILTERS.map((value) => (
              <SelectItem key={value} value={value}>
                {filterLabel(value, "All fulfillment")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-3 xl:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full rounded-lg" />
          ))
        ) : orders.length === 0 ? (
          <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          orders.map((order) => (
            <div key={order._id} className="space-y-3 rounded-lg border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{order.orderReference}</p>
                    <FulfilledByBadge fulfilledBy={order.fulfilledBy} />
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {sourceLabel(order)}
                    {order.externalReference ? ` · ${order.externalReference}` : ""}
                  </p>
                  {order.checkoutReference ? (
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {order.checkoutReference}
                    </p>
                  ) : null}
                </div>
                <LogisticsStatusBadge shipment={order.latestShipment} />
              </div>
              <div className="space-y-1 text-sm">
                <p className="truncate">{order.customer?.name || "—"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {order.customer?.email}
                </p>
                <p className="font-medium">{formatNaira(order.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <PaymentStatusBadge status={order.paymentStatus} />
                <FulfillmentStatusBadge status={order.fulfillmentStatus} />
              </div>
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span
                  className="text-xs text-muted-foreground"
                  title={formatDateTime(order.paidAt)}
                >
                  {order.paidAt ? `Paid ${formatRelativeTime(order.paidAt)}` : "Not paid"}
                </span>
                {renderAction(order)}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden rounded-lg border xl:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Fulfillment</TableHead>
              <TableHead>Logistics</TableHead>
              <TableHead>Paid</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={8}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order._id}>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{order.orderReference}</p>
                      <FulfilledByBadge fulfilledBy={order.fulfilledBy} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatNaira(order.totalAmount)}
                    </p>
                    {order.checkoutReference ? (
                      <p className="font-mono text-xs text-muted-foreground">
                        {order.checkoutReference}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-[12rem] truncate">
                    <p className="truncate">{sourceLabel(order)}</p>
                    {order.externalReference ? (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {order.externalReference}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-[14rem]">
                    <p className="truncate">{order.customer?.name || "—"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {order.customer?.email}
                    </p>
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                  </TableCell>
                  <TableCell>
                    <LogisticsStatusBadge shipment={order.latestShipment} />
                  </TableCell>
                  <TableCell>
                    <span className="text-sm" title={formatDateTime(order.paidAt)}>
                      {order.paidAt ? formatRelativeTime(order.paidAt) : "—"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{renderAction(order)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.pages} · {pagination.total}{" "}
            {pagination.total === 1 ? "order" : "orders"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Next page"
              disabled={page >= pagination.pages}
              onClick={() =>
                setPage((current) => Math.min(pagination.pages, current + 1))
              }
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
