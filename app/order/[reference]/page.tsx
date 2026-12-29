import type { Metadata } from 'next'
import { OrderStatusView } from '@/components/storefronts/public/OrderStatusView'
import { getPublicStorefront } from '@/lib/publicStorefrontServer'

export const metadata: Metadata = {
  title: 'Order confirmation',
  description: 'Your storefront order confirmation.',
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>
  searchParams: Promise<{
    status?: string
    storefront?: string
    amount?: string
  }>
}) {
  const { reference } = await params
  const query = await searchParams
  const amount = Number(first(query.amount))
  const storefrontSlug = first(query.storefront)
  let storefrontName: string | undefined
  let storefrontTheme: string | undefined
  if (storefrontSlug) {
    try {
      const storefront = await getPublicStorefront(storefrontSlug, { page: 1, limit: 1 })
      storefrontName = storefront?.storefront.name
      storefrontTheme = storefront?.storefront.displaySettings?.theme
    } catch {
      // The confirmation page still works if the storefront lookup fails.
    }
  }

  return (
    <OrderStatusView
      status={query.status === 'success' ? 'success' : 'pending'}
      reference={reference}
      storefrontSlug={storefrontSlug}
      storefrontName={storefrontName}
      storefrontTheme={storefrontTheme}
      amount={Number.isFinite(amount) ? amount : undefined}
    />
  )
}
