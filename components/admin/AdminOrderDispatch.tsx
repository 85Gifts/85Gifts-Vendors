"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  FulfilledByBadge,
  FulfillmentStatusBadge,
  LogisticsStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/OrderStatusBadges"
import { OrderTrackingPanel } from "@/components/admin/OrderTrackingPanel"
import { PlatformFulfillmentCard } from "@/components/admin/PlatformFulfillmentCard"
import { useToast } from "@/components/ui/use-toast"
import type {
  AdminOrder,
  AdminOrderDetail,
  LogisticsQuote,
  LogisticsState,
  LogisticsTrack,
  ShipmentContactSnapshot,
} from "@/app/types/adminOrder"
import { adminApi, adminFieldErrors } from "@/lib/adminApi"
import { formatNaira } from "@/lib/currency"
import { fetchLogisticsStates, quoteLogistics } from "@/lib/logisticsApi"
import {
  formFromPrefill,
  splitFieldErrors,
  toDispatchBody,
  validateDispatchForm,
  type DispatchFormState,
} from "@/lib/orderLogistics"
import { cn } from "@/lib/utils"

function attentionClass(invalid: boolean, warn: boolean) {
  if (invalid) return "border-destructive"
  if (warn) return "border-amber-500 dark:border-amber-400"
  return undefined
}

function formatDeliveryAddress(address: AdminOrder["deliveryAddress"]) {
  if (!address) return "No delivery address on the order."
  const line = [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.country,
    address.postalCode,
  ].filter(Boolean)
  return line.length ? line.join(", ") : "No delivery address on the order."
}

function formatQuoteAmount(quote: LogisticsQuote) {
  const amount = Number(quote.amount)
  if (!Number.isFinite(amount)) return "—"
  if (!quote.currency || quote.currency === "NGN") return formatNaira(amount)
  return `${quote.currency} ${amount.toLocaleString("en-NG")}`
}

function stateOptions(states: LogisticsState[], current: string) {
  if (current && !states.some((state) => state.name === current)) {
    return [{ name: current }, ...states]
  }
  return states
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-amber-700 dark:text-amber-300">{hint}</p>
      ) : null}
    </div>
  )
}

function ContactFields({
  title,
  description,
  side,
  contact,
  errors,
  disabled,
  states,
  statesLoading,
  hints,
  onChange,
}: {
  title: string
  description: string
  side: "pickup" | "dropoff"
  contact: ShipmentContactSnapshot
  errors: Record<string, string>
  disabled: boolean
  states: LogisticsState[]
  statesLoading: boolean
  hints: { state?: string; phone?: string }
  onChange: (key: keyof ShipmentContactSnapshot, value: string) => void
}) {
  const stateError = errors[`${side}.state`]
  const phoneError = errors[`${side}.phone`]
  const options = stateOptions(states, contact.state)

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="State"
          htmlFor={`${side}-state`}
          error={stateError}
          hint={hints.state}
        >
          <Select
            value={contact.state || undefined}
            onValueChange={(value) => onChange("state", value)}
            disabled={disabled || statesLoading}
          >
            <SelectTrigger
              id={`${side}-state`}
              aria-invalid={Boolean(stateError)}
              className={cn(
                "w-full",
                attentionClass(Boolean(stateError), Boolean(hints.state))
              )}
            >
              <SelectValue
                placeholder={statesLoading ? "Loading states…" : "Select state"}
              />
            </SelectTrigger>
            <SelectContent>
              {options.map((state) => (
                <SelectItem key={state.name} value={state.name}>
                  {state.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field
          label="Phone"
          htmlFor={`${side}-phone`}
          error={phoneError}
          hint={hints.phone}
        >
          <Input
            id={`${side}-phone`}
            value={contact.phone}
            disabled={disabled}
            aria-invalid={Boolean(phoneError)}
            onChange={(event) => onChange("phone", event.target.value)}
            className={attentionClass(Boolean(phoneError), Boolean(hints.phone))}
          />
        </Field>
        <Field
          label="Name"
          htmlFor={`${side}-name`}
          error={errors[`${side}.name`]}
        >
          <Input
            id={`${side}-name`}
            value={contact.name}
            disabled={disabled}
            aria-invalid={Boolean(errors[`${side}.name`])}
            onChange={(event) => onChange("name", event.target.value)}
          />
        </Field>
        <Field
          label="Email"
          htmlFor={`${side}-email`}
          error={errors[`${side}.email`]}
        >
          <Input
            id={`${side}-email`}
            type="email"
            value={contact.email ?? ""}
            disabled={disabled}
            aria-invalid={Boolean(errors[`${side}.email`])}
            onChange={(event) => onChange("email", event.target.value)}
          />
        </Field>
        <Field label="City" htmlFor={`${side}-city`}>
          <Input
            id={`${side}-city`}
            value={contact.city ?? ""}
            disabled={disabled}
            onChange={(event) => onChange("city", event.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field
            label="Address"
            htmlFor={`${side}-address`}
            error={errors[`${side}.address`]}
          >
            <Textarea
              id={`${side}-address`}
              value={contact.address}
              disabled={disabled}
              aria-invalid={Boolean(errors[`${side}.address`])}
              onChange={(event) => onChange("address", event.target.value)}
              className="min-h-20"
            />
          </Field>
        </div>
      </div>
    </section>
  )
}

export default function AdminOrderDispatch() {
  const params = useParams()
  const orderId = Array.isArray(params.id) ? params.id[0] : params.id
  const { toast } = useToast()
  const formReadyFor = useRef<string | null>(null)
  const loadSeq = useRef(0)
  const trackSeq = useRef(0)

  const [detail, setDetail] = useState<AdminOrderDetail | null>(null)
  const [form, setForm] = useState<DispatchFormState>(() => formFromPrefill(null))
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [submitError, setSubmitError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const [states, setStates] = useState<LogisticsState[]>([])
  const [statesLoading, setStatesLoading] = useState(true)
  const [statesError, setStatesError] = useState("")

  const [quote, setQuote] = useState<LogisticsQuote | null>(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState("")

  const [track, setTrack] = useState<LogisticsTrack | null>(null)
  const [tracking, setTracking] = useState(false)
  const [trackError, setTrackError] = useState("")

  const loadOrder = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      if (!orderId) return
      const seq = ++loadSeq.current
      if (mode === "initial") {
        setLoading(true)
        setError("")
      }
      try {
        const next = await adminApi.getOrder(orderId)
        if (seq !== loadSeq.current) return
        setDetail(next)
        if (formReadyFor.current !== orderId) {
          setForm(formFromPrefill(next.logisticsPrefill))
          setFieldErrors({})
          formReadyFor.current = orderId
        }
      } catch (err) {
        if (seq !== loadSeq.current) return
        if (mode === "initial") {
          setDetail(null)
          setError(err instanceof Error ? err.message : "Could not load this order.")
        }
      } finally {
        if (mode === "initial" && seq === loadSeq.current) setLoading(false)
      }
    },
    [orderId]
  )

  const loadStates = useCallback(async () => {
    setStatesLoading(true)
    setStatesError("")
    try {
      setStates(await fetchLogisticsStates())
    } catch (err) {
      setStatesError(
        err instanceof Error ? err.message : "Could not load Fez states."
      )
    } finally {
      setStatesLoading(false)
    }
  }, [])

  const loadTrack = useCallback(async () => {
    if (!orderId) return
    const seq = ++trackSeq.current
    setTracking(true)
    setTrackError("")
    try {
      const next = await adminApi.trackLogistics(orderId)
      if (seq !== trackSeq.current) return
      setTrack(next)
      if (next.fulfillmentStatus) {
        const syncedStatus = next.fulfillmentStatus
        setDetail((current) =>
          current
            ? {
                ...current,
                order: { ...current.order, fulfillmentStatus: syncedStatus },
              }
            : current
        )
      }
    } catch (err) {
      if (seq !== trackSeq.current) return
      setTrackError(
        err instanceof Error ? err.message : "Could not load Fez tracking."
      )
    } finally {
      if (seq === trackSeq.current) setTracking(false)
    }
  }, [orderId])

  useEffect(() => {
    trackSeq.current += 1
    setTrack(null)
    setTrackError("")
    setTracking(false)
    if (!orderId) {
      setLoading(false)
      setError("Order not found.")
      return
    }
    void loadOrder("initial")
  }, [loadOrder, orderId])

  const loadedShipment =
    detail && detail.order._id === orderId ? detail.latestShipment : null
  const trackableExternalId =
    loadedShipment?.status === "created" ? loadedShipment.externalId : undefined

  useEffect(() => {
    if (!orderId || !trackableExternalId) return
    void loadTrack()
  }, [orderId, trackableExternalId, loadTrack])

  useEffect(() => {
    void loadStates()
  }, [loadStates])

  useEffect(() => {
    const weight = Number(form.weightKg)
    if (
      !form.pickup.state ||
      !form.dropoff.state ||
      !Number.isInteger(weight) ||
      weight < 1 ||
      weight > 1000
    ) {
      setQuote(null)
      setQuoteError("")
      setQuoteLoading(false)
      return
    }

    let cancelled = false
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true)
      setQuoteError("")
      try {
        const next = await quoteLogistics({
          pickupState: form.pickup.state,
          dropoffState: form.dropoff.state,
          weightKg: weight,
        })
        if (!cancelled) setQuote(next)
      } catch (err) {
        if (!cancelled) {
          setQuote(null)
          setQuoteError(
            err instanceof Error ? err.message : "Could not load a delivery quote."
          )
        }
      } finally {
        if (!cancelled) setQuoteLoading(false)
      }
    }, 400)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [form.pickup.state, form.dropoff.state, form.weightKg])

  const clearError = (field: string) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const updateContact = (
    side: "pickup" | "dropoff",
    key: keyof ShipmentContactSnapshot,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [side]: { ...current[side], [key]: value },
    }))
    clearError(`${side}.${key}`)
  }

  const updateField = <K extends "weightKg" | "declaredValue" | "itemDescription" | "additionalDetails">(
    key: K,
    value: DispatchFormState[K]
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
    clearError(key)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const terminal =
      detail?.order.fulfillmentStatus === "cancelled" ||
      detail?.order.fulfillmentStatus === "delivered"
    if (!detail?.canDispatch || terminal || !orderId || submitting) return

    const validation = validateDispatchForm(form)
    if (validation.length) {
      setFieldErrors(
        Object.fromEntries(validation.map((item) => [item.field, item.message]))
      )
      setSubmitError("Fix the highlighted fields before dispatching.")
      window.setTimeout(() => {
        document
          .querySelector('[aria-invalid="true"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" })
      }, 0)
      return
    }

    setSubmitting(true)
    setSubmitError("")
    setFieldErrors({})
    try {
      const result = await adminApi.dispatchLogistics(orderId, toDispatchBody(form))
      toast({
        title: "Logistics dispatched",
        description: result.shipment.externalId
          ? `Fez order ${result.shipment.externalId}`
          : "Fez accepted the shipment.",
        variant: "success",
      })
      setDetail((current) =>
        current
          ? {
              ...current,
              canDispatch: false,
              needsLogistics: false,
              order: {
                ...current.order,
                fulfillmentStatus: result.order.fulfillmentStatus ?? "processing",
                activeShipmentId:
                  result.order.activeShipmentId ?? result.shipment._id,
              },
              latestShipment: {
                _id: result.shipment._id,
                status: result.shipment.status,
                externalId: result.shipment.externalId,
                attemptNumber:
                  result.shipment.attemptNumber ??
                  (current.latestShipment?.attemptNumber ?? 0) + 1,
                dispatchedAt: result.shipment.dispatchedAt,
              },
            }
          : current
      )
      void loadOrder("refresh")
    } catch (err) {
      const parsed = splitFieldErrors(adminFieldErrors(err))
      setFieldErrors(parsed.fields)
      const message = err instanceof Error ? err.message : "Dispatch failed."
      const extra = parsed.extra.filter((item) => item !== message)
      setSubmitError([message, ...extra].join(" "))
      void loadOrder("refresh")
    } finally {
      setSubmitting(false)
    }
  }

  const copyFezId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast({ title: "Fez reference copied" })
    } catch {
      toast({
        title: "Could not copy",
        description: value,
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/orders">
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

  const cancelledOrder = detail.order.fulfillmentStatus === "cancelled"
  const deliveredOrder = detail.order.fulfillmentStatus === "delivered"
  const terminalOrder = cancelledOrder || deliveredOrder
  const editable = detail.canDispatch && !submitting && !terminalOrder
  const shipment = detail.latestShipment
  const fezId =
    shipment?.status === "created" && shipment.externalId
      ? shipment.externalId
      : ""

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" className="shrink-0" asChild>
          <Link href="/admin/orders" aria-label="Back to orders">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h2 className="text-base font-semibold sm:text-lg">Dispatch logistics</h2>
          <p className="truncate text-sm text-muted-foreground">
            {detail.order.orderReference}
            {" · "}
            {detail.order.channel === "api"
              ? "API"
              : detail.order.storefrontName || "—"}
            {detail.order.externalReference
              ? ` · ${detail.order.externalReference}`
              : ""}
            {detail.order.checkoutReference
              ? ` · ${detail.order.checkoutReference}`
              : ""}
          </p>
        </div>
      </div>

      <div className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">
        Delivery is free to the customer. The platform pays Fez.
      </div>

      {cancelledOrder && (
        <div className="rounded-lg border px-4 py-3 text-sm">
          This order is cancelled, so it cannot be dispatched.
        </div>
      )}

      {deliveredOrder && (
        <div className="rounded-lg border px-4 py-3 text-sm">
          This order is delivered, so it cannot be dispatched.
        </div>
      )}

      {detail.order.paymentStatus !== "paid" && (
        <div className="rounded-lg border px-4 py-3 text-sm">
          This order is {detail.order.paymentStatus}, so it cannot be dispatched.
        </div>
      )}

      {fezId && (
        <div className="rounded-lg border border-green-600/30 bg-green-50 px-4 py-3 text-sm dark:bg-green-950/40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Fez reference</span>
            <code className="font-mono">{fezId}</code>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label="Copy Fez reference"
              onClick={() => copyFezId(fezId)}
            >
              <Copy className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      {fezId && (
        <OrderTrackingPanel
          track={track}
          loading={tracking}
          error={trackError}
          platformOrder={detail.order.fulfilledBy === "platform"}
          onRefresh={() => void loadTrack()}
        />
      )}

      {detail.canDispatch && shipment?.status === "failed" && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium text-destructive">
            Attempt {shipment.attemptNumber} failed
          </p>
          {shipment.lastError && (
            <p className="mt-1 text-destructive">{shipment.lastError}</p>
          )}
          <p className="mt-2 text-muted-foreground">
            The order is still paid. Correct the details and dispatch again.
          </p>
        </div>
      )}

      <form
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
        autoComplete="off"
        onSubmit={handleSubmit}
      >
        <div className="space-y-4">
          {submitError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {submitError}
            </div>
          )}
          {statesError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <p>{statesError}</p>
              <Button type="button" size="sm" variant="outline" onClick={loadStates}>
                Reload states
              </Button>
            </div>
          )}

          <ContactFields
            title="Pickup"
            description={
              detail.order.fulfilledBy === "platform"
                ? "Platform warehouse. The address is prefilled from server config. Fill any blank fields."
                : "Vendor business. Pickup state is often blank until you choose it."
            }
            side="pickup"
            contact={form.pickup}
            errors={fieldErrors}
            disabled={!editable}
            states={states}
            statesLoading={statesLoading}
            hints={{
              state:
                editable && !form.pickup.state
                  ? "Choose the Fez state for the vendor pickup."
                  : undefined,
            }}
            onChange={(key, value) => updateContact("pickup", key, value)}
          />
          <ContactFields
            title="Dropoff"
            description="Customer delivery. Phone is required even when checkout left it blank."
            side="dropoff"
            contact={form.dropoff}
            errors={fieldErrors}
            disabled={!editable}
            states={states}
            statesLoading={statesLoading}
            hints={{
              state:
                editable && !form.dropoff.state
                  ? "Choose the customer's Fez state."
                  : undefined,
              phone:
                editable && !form.dropoff.phone.trim()
                  ? "Checkout did not include a phone. Fez requires one."
                  : undefined,
            }}
            onChange={(key, value) => updateContact("dropoff", key, value)}
          />

          <section className="space-y-4 rounded-lg border p-4">
            <div>
              <h3 className="font-medium">Package</h3>
              <p className="text-sm text-muted-foreground">
                Declared value is the goods value sent to Fez, not a shipping fee.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Weight (kg)" htmlFor="weight" error={fieldErrors.weightKg}>
                <Input
                  id="weight"
                  inputMode="numeric"
                  value={form.weightKg}
                  disabled={!editable}
                  aria-invalid={Boolean(fieldErrors.weightKg)}
                  onChange={(event) => updateField("weightKg", event.target.value)}
                />
              </Field>
              <Field
                label="Declared value (NGN)"
                htmlFor="declared-value"
                error={fieldErrors.declaredValue}
              >
                <Input
                  id="declared-value"
                  inputMode="decimal"
                  value={form.declaredValue}
                  disabled={!editable}
                  aria-invalid={Boolean(fieldErrors.declaredValue)}
                  onChange={(event) =>
                    updateField("declaredValue", event.target.value)
                  }
                />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label="Item description"
                  htmlFor="item-description"
                  error={fieldErrors.itemDescription}
                >
                  <Textarea
                    id="item-description"
                    value={form.itemDescription}
                    disabled={!editable}
                    aria-invalid={Boolean(fieldErrors.itemDescription)}
                    onChange={(event) =>
                      updateField("itemDescription", event.target.value)
                    }
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Additional details"
                  htmlFor="additional-details"
                  error={fieldErrors.additionalDetails}
                >
                  <Textarea
                    id="additional-details"
                    value={form.additionalDetails}
                    disabled={!editable}
                    aria-invalid={Boolean(fieldErrors.additionalDetails)}
                    onChange={(event) =>
                      updateField("additionalDetails", event.target.value)
                    }
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <Checkbox
                  checked={form.fragile}
                  disabled={!editable}
                  onCheckedChange={(checked) =>
                    setForm((current) => ({
                      ...current,
                      fragile: checked === true,
                    }))
                  }
                />
                Fragile
              </label>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <section className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <FulfilledByBadge fulfilledBy={detail.order.fulfilledBy} />
              <PaymentStatusBadge status={detail.order.paymentStatus} />
              <FulfillmentStatusBadge status={detail.order.fulfillmentStatus} />
              <LogisticsStatusBadge shipment={shipment} />
            </div>
            <div>
              <p className="font-medium">{detail.order.customer?.name || "—"}</p>
              <p className="text-sm text-muted-foreground">
                {detail.order.customer?.email}
              </p>
              {detail.order.customer?.phone && (
                <p className="text-sm text-muted-foreground">
                  {detail.order.customer.phone}
                </p>
              )}
            </div>
            <ul className="space-y-1 text-sm">
              {(detail.order.items ?? []).map((item, index) => (
                <li key={`${item.productId}-${index}`} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {item.quantity}× {item.name}
                    {item.variantLabel ? ` (${item.variantLabel})` : ""}
                  </span>
                  <span className="shrink-0">{formatNaira(item.totalPrice)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatNaira(detail.order.subtotal)}</span>
              </div>
              <div className="flex justify-between gap-3 font-medium">
                <span>{detail.order.channel === "api" ? "Wholesale (wallet)" : "Customer total"}</span>
                <span>{formatNaira(detail.order.totalAmount)}</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Order delivery address
              </p>
              <p className="mt-1 text-sm">
                {formatDeliveryAddress(detail.order.deliveryAddress)}
              </p>
            </div>
          </section>

          <PlatformFulfillmentCard
            order={detail.order}
            onUpdated={(updated) =>
              setDetail((current) =>
                current ? { ...current, order: { ...current.order, ...updated } } : current
              )
            }
          />

          <section className="space-y-1 rounded-lg border p-4">
            <p className="text-sm font-medium">Platform delivery cost</p>
            <p className="text-xs text-muted-foreground">
              Fez estimate for this dispatch. It is not added to the customer total.
            </p>
            {quoteLoading ? (
              <p className="pt-2 text-sm text-muted-foreground">Checking Fez…</p>
            ) : quote ? (
              <p className="pt-2 text-sm">
                <span className="font-medium">{formatQuoteAmount(quote)}</span>
                {quote.eta ? ` · ${quote.eta}` : ""}
              </p>
            ) : quoteError ? (
              <p className="pt-2 text-sm text-muted-foreground">{quoteError}</p>
            ) : (
              <p className="pt-2 text-sm text-muted-foreground">
                Choose both states and a weight to see the estimate.
              </p>
            )}
          </section>

          {detail.canDispatch && !terminalOrder ? (
            <Button
              type="submit"
              className="w-full"
              disabled={submitting || states.length === 0}
            >
              {submitting
                ? "Dispatching…"
                : shipment?.status === "failed"
                  ? "Retry dispatch"
                  : "Dispatch with Fez"}
            </Button>
          ) : (
            <Button type="button" variant="outline" className="w-full" asChild>
              <Link href="/admin/orders">Back to orders</Link>
            </Button>
          )}
        </aside>
      </form>
    </div>
  )
}
