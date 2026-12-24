import CatalogProductEditor from "@/components/admin/catalog/CatalogProductEditor"

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  return <CatalogProductEditor key={slug} slug={slug} />
}
