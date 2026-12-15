"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react"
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
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadges"
import { describeError } from "@/lib/apiErrors"
import { formatNaira } from "@/lib/currency"
import { formatRelativeTime } from "@/lib/formatTime"
import { vendorOrdersApi } from "@/lib/vendorOrdersApi"
import { orderShipper, orderSourceLabel, isApiOrder, type VendorOrder, type VendorOrderFulfilledBy, type VendorOrderFulfillmentStatus } from "@/app/types/vendorOrder"

const PAGE_SIZE = 20

type Queue = "fulfil" | "shipped" | "delivered" | "all"

function itemCount(order: VendorOrder): number {
  return (order.items ?? []).reduce((total, item) => total + (item.quantity || 0), 0)
}

function EarningsCell({ order }: { order: VendorOrder }) {
  if (isApiOrder(order)) {
    return (
      <span className="text-sm text-muted-foreground">
        —
        <span className="block text-xs">No earnings</span>
      </span>
    )
  }
  if (orderShipper(order) !== "platform") {
    if (order.earningsCredited && typeof order.earnings?.netCredited === "number") {
      return (
        <span className="text-sm">
          {formatNaira(order.earnings.netCredited)}
          <span className="block text-xs text-muted-foreground">Paid at checkout</span>
        </span>
      )
    }
    return <span className="text-sm text-muted-foreground">—</span>
  }

  const margin = order.catalogEconomics?.vendorMargin
  if (typeof margin !== "number") {
    return <span className="text-sm text-muted-foreground">—</span>
  }
  if (order.fulfillmentStatus === "cancelled") {
    return (
      <span className="text-sm">
        {formatNaira(margin)}
        <span className="block text-xs text-muted-foreground">Not paid</span>
      </span>
    )
  }
  return (
    <span className="text-sm">
      {formatNaira(order.earningsCredited ? order.earnings?.netCredited ?? margin : margin)}
      <span className="block text-xs text-muted-foreground">
        {order.earningsCredited ? "Paid" : "Pending"}
      </span>
    </span>
  )
}

export default function VendorOrders() {
  const [orders, setOrders] = useState<VendorOrder[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    pages: 1,
  })
  const [queue, setQueue] = useState<Queue>("fulfil")
  const [shipper, setShipper] = useState<VendorOrderFulfilledBy | "all">("all")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const requestId = useRef(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const load = useCallback(async (silent = false) => {
    const id = ++requestId.current
    if (!silent) setLoading(true)
    setError("")
    try {
      const fulfillmentStatus: VendorOrderFulfillmentStatus | undefined =
        queue === "fulfil"
          ? "pending"
          : queue === "shipped"
            ? "shipped"
            : queue === "delivered"
              ? "delivered"
              : undefined
      const result = await vendorOrdersApi.list({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        paymentStatus: queue === "fulfil" ? "paid" : undefined,
        fulfillmentStatus,
        fulfilledBy: shipper === "all" ? undefined : shipper,
      })
      if (id !== requestId.current) return
      setOrders(result.orders ?? [])
      setPagination(
        result.pagination ?? {
          page: 1,
          limit: PAGE_SIZE,
          total: 0,
          pages: 0,
        }
      )
    } catch (err) {
      if (id !== requestId.current) return
      setError(describeError(err, "Could not load orders."))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [page, search, queue, shipper])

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

  const empty =
    queue === "fulfil"
      ? "No paid orders are waiting to be fulfilled."
      : "No orders match these filters."

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-base font-semibold sm:text-lg">Orders</h2>
          <p className="text-sm text-muted-foreground">
            Paid orders for your products are yours to update. Catalog orders
            and API orders are fulfilled by 85gifts. An API order is paid from
            your wallet and earns no margin.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Refresh orders"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <Tabs
        value={queue}
        onValueChange={(value) => {
          setPage(1)
          setQueue(value as Queue)
        }}
      >
        <TabsList>
          <TabsTrigger value="fulfil">To fulfil</TabsTrigger>
          <TabsTrigger value="shipped">Shipped</TabsTrigger>
          <TabsTrigger value="delivered">Delivered</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Order, customer, or storefront"
            className="pl-9"
          />
        </div>
        <Select
          value={shipper}
          onValueChange={(value) => {
            setPage(1)
            setShipper(value as VendorOrderFulfilledBy | "all")
          }}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Shipper" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All shippers</SelectItem>
            <SelectItem value="vendor">Mine</SelectItem>
            <SelectItem value="platform">Platform</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-3 lg:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full" />
          ))
        ) : orders.length === 0 ? (
          <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
            {empty}
          </div>
        ) : (
          orders.map((order) => (
            <Link
              key={order._id}
              href={`/dashboard/orders/${order._id}`}
              className="block space-y-2 rounded-lg border p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{order.orderReference}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {order.customer?.name} · {orderSourceLabel(order)}
                  </p>
                </div>
                {orderShipper(order) === "platform" && (
                  <Badge variant="secondary">Fulfilled by 85gifts</Badge>
                )}
                {isApiOrder(order) && <Badge variant="outline">API</Badge>}
              </div>
              <div className="flex flex-wrap gap-2">
                <PaymentStatusBadge status={order.paymentStatus} />
                <FulfillmentStatusBadge status={order.fulfillmentStatus} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>{formatNaira(order.totalAmount)}</span>
                <span className="text-muted-foreground">
                  {itemCount(order)} items
                </span>
              </div>
            </Link>
          ))
        )}
      </div>

      <div className="hidden rounded-lg border lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Earnings</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Fulfillment</TableHead>
              <TableHead className="text-right"> </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={9}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                  {empty}
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order._id}>
                  <TableCell>
                    <p className="font-medium">{order.orderReference}</p>
                    {orderShipper(order) === "platform" && (
                      <Badge variant="secondary" className="mt-1">
                        Fulfilled by 85gifts
                      </Badge>
                    )}
                    {isApiOrder(order) && (
                      <Badge variant="outline" className="mt-1 ml-1">
                        API
                      </Badge>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(order.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p>{order.customer?.name || "—"}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.customer?.email}
                    </p>
                  </TableCell>
                  <TableCell>{orderSourceLabel(order)}</TableCell>
                  <TableCell>{itemCount(order)}</TableCell>
                  <TableCell>{formatNaira(order.totalAmount)}</TableCell>
                  <TableCell>
                    <EarningsCell order={order} />
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/dashboard/orders/${order._id}`}>View</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page || page} of {pagination.pages} · {pagination.total}{" "}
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
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
