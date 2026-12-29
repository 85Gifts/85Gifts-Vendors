'use client'

import { useEffect, useState } from 'react'
import { formatNaira } from '@/lib/currency'
import { readCheckoutSummary } from '@/lib/checkoutSummary'
import { publicStorefrontApi } from '@/lib/publicStorefrontApi'
import type { StorefrontCheckoutOrder } from '@/app/types/publicStorefront'

function shipperLabel(fulfilledBy: StorefrontCheckoutOrder['fulfilledBy']) {
  return fulfilledBy === 'platform' ? 'Ships separately' : 'Ships from the store'
}

export function CheckoutParcels({ reference }: { reference?: string }) {
  const [orders, setOrders] = useState<StorefrontCheckoutOrder[]>([])
  const [checkoutReference, setCheckoutReference] = useState<string>()

  useEffect(() => {
    if (!reference) return
    const stored = readCheckoutSummary(reference)
    setOrders(stored?.orders ?? [])
    setCheckoutReference(stored?.checkoutReference)

    const orderReference =
      reference.startsWith('ORD-')
        ? reference
        : stored?.orderReference || stored?.orders[0]?.orderReference
    if (!orderReference) return

    let cancelled = false
    publicStorefrontApi
      .getOrder(orderReference)
      .then((order) => {
        if (cancelled || order.orders.length === 0) return
        setOrders((current) => {
          if (current.length > order.orders.length) {
            const remote = new Map(
              order.orders.map((parcel) => [parcel.orderReference, parcel])
            )
            return current.map((parcel) => remote.get(parcel.orderReference) ?? parcel)
          }
          return order.orders
        })
        setCheckoutReference(
          (current) => order.checkoutReference ?? stored?.checkoutReference ?? current
        )
      })
      .catch(() => {
        // The saved checkout still shows the parcels if the order lookup is unavailable.
      })

    return () => {
      cancelled = true
    }
  }, [reference])

  if (orders.length === 0) return null

  const split = orders.length > 1

  return (
    <div className="mt-4 overflow-hidden rounded-[1.6rem] border border-border bg-background text-left">
      <div className="border-b border-border p-5 sm:p-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {split ? 'Deliveries' : 'Delivery'}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {split
            ? 'This payment covers two deliveries. Each ships separately.'
            : shipperLabel(orders[0].fulfilledBy)}
        </p>
        {checkoutReference ? (
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            Checkout {checkoutReference}
          </p>
        ) : null}
      </div>
      <ul>
        {orders.map((order) => (
          <li
            key={order.orderReference}
            className="flex items-start justify-between gap-4 border-b border-border p-5 last:border-b-0 sm:p-6"
          >
            <div className="min-w-0">
              <p className="break-all font-mono text-sm text-foreground">
                {order.orderReference}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {shipperLabel(order.fulfilledBy)}
                {typeof order.itemCount === 'number'
                  ? ` · ${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`
                  : ''}
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold">
              {formatNaira(order.totalAmount)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
