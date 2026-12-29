import type { Metadata } from 'next'
import { OrderStatusView } from '@/components/storefronts/public/OrderStatusView'
import { getPublicStorefront } from '@/lib/publicStorefrontServer'

export const metadata: Metadata = {
  title: 'Payment confirmation',
  description: 'Confirming your storefront payment.',
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function OrderCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{
    reference?: string
    trxref?: string
    storefront?: string
  }>
}) {
  const query = await searchParams
  const reference = first(query.reference) || first(query.trxref)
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
      status={reference ? 'received' : 'pending'}
      reference={reference}
      storefrontSlug={storefrontSlug}
      storefrontName={storefrontName}
      storefrontTheme={storefrontTheme}
    />
  )
}
