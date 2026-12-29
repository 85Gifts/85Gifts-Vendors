import Link from 'next/link'
import {
  ArrowUpRightIcon,
  CircleCheckBigIcon,
  ClockIcon,
  MailIcon,
  ShieldCheckIcon,
  StoreIcon,
} from '@animateicons/react/lucide'
import { CheckoutParcels } from '@/components/storefronts/public/CheckoutParcels'
import { formatNaira } from '@/lib/currency'
import { STOREFRONT_PATTERN_STYLE, storefrontInitials } from '@/lib/storefrontVisuals'

function storefrontThemeClass(theme?: string) {
  const value = theme?.toLowerCase()
  if (value === 'light') return 'storefront-theme-light'
  if (value === 'dark') return 'storefront-theme-dark'
  return ''
}

export function OrderStatusView({
  status,
  reference,
  storefrontSlug,
  storefrontName,
  storefrontTheme,
  amount,
}: {
  status: 'success' | 'received' | 'pending'
  reference?: string
  storefrontSlug?: string
  storefrontName?: string
  storefrontTheme?: string
  amount?: number
}) {
  const isSuccess = status === 'success'
  const isReceived = status === 'received'
  const heading = isSuccess
    ? 'Order placed successfully'
    : isReceived
      ? 'Payment received'
      : 'We are confirming your order'
  const description = isSuccess
    ? 'Your order has been created. Keep the reference below — you will also receive a confirmation email.'
    : isReceived
      ? 'Paystack has sent you back to us. We are confirming the payment and will email you as soon as it clears.'
      : 'We have received your payment reference. Your order will be confirmed once payment verification completes.'
  const displayName = storefrontName?.trim() || 'Storefront'

  return (
    <div
      className={`min-h-screen bg-background text-foreground ${storefrontThemeClass(storefrontTheme)}`}
    >
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href={storefrontSlug ? `/store/${storefrontSlug}` : '/'}
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-bold text-white">
              {storefrontInitials(displayName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold leading-tight">
                {displayName}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Order confirmation
              </span>
            </span>
          </Link>
          {storefrontSlug ? (
            <Link
              href={`/store/${storefrontSlug}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium transition-colors hover:bg-muted"
            >
              <StoreIcon size={15} />
              <span className="hidden sm:inline">Visit store</span>
            </Link>
          ) : null}
        </div>
      </header>

      <main className="relative overflow-hidden bg-card pb-20 pt-10 text-foreground sm:pb-28 sm:pt-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={STOREFRONT_PATTERN_STYLE}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-2xl px-4 sm:px-6">
          <div className="text-center">
            <div
              className={`mx-auto flex size-16 items-center justify-center rounded-2xl border shadow-sm ${
                isSuccess || isReceived
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'
              }`}
            >
              {isSuccess || isReceived ? (
                <CircleCheckBigIcon size={32} />
              ) : (
                <ClockIcon size={32} />
              )}
            </div>

            <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
              {heading}
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          </div>

          {reference ? (
            <div className="mt-8 overflow-hidden rounded-[1.6rem] border border-border bg-background">
              <div className="border-b border-border p-5 sm:p-6">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Order reference
                </p>
                <p className="mt-2 break-all font-mono text-lg font-semibold text-foreground sm:text-xl">
                  {reference}
                </p>
              </div>
              {typeof amount === 'number' && Number.isFinite(amount) ? (
                <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
                  <span className="text-sm text-muted-foreground">Order total</span>
                  <span className="text-xl font-bold">
                    {amount > 0 ? formatNaira(amount) : 'Free order'}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}

          <CheckoutParcels reference={reference} />

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border bg-background p-4 text-left text-xs leading-relaxed text-muted-foreground">
            <MailIcon size={16} className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              A confirmation email will be sent to the address you provided at
              checkout. If you do not see it, check your spam folder.
            </span>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            {storefrontSlug ? (
              <Link
                href={`/store/${storefrontSlug}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
              >
                <StoreIcon size={16} />
                Back to storefront
                <ArrowUpRightIcon size={16} />
              </Link>
            ) : null}
          </div>

          <div className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheckIcon size={14} className="text-emerald-600 dark:text-emerald-400" />
            Payments secured by Paystack
          </div>
        </div>
      </main>
    </div>
  )
}
