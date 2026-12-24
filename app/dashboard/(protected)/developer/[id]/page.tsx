import ApplicationDetail from "@/components/developer/ApplicationDetail"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ApplicationDetail applicationId={id} />
}
