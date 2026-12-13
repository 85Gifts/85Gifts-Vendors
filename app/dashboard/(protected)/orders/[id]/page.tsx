import VendorOrderDetail from "@/components/orders/VendorOrderDetail"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <VendorOrderDetail orderId={id} />
}
