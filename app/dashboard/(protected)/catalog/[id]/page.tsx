import VendorCatalogProduct from "@/components/catalog/VendorCatalogProduct"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <VendorCatalogProduct productId={id} />
}
