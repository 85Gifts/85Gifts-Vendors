"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { KeyRound, MailWarning, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useVendorAuth } from "@/contexts/VendorAuthContext"
import { apiAccessApi } from "@/lib/apiAccessApi"
import { describeError } from "@/lib/apiErrors"
import {
  MAX_APPLICATIONS_PER_VENDOR,
  type ApiApplication,
} from "@/app/types/apiAccess"
import { ApplicationFormDialog } from "./ApplicationFormDialog"
import { DeveloperDocs } from "./DeveloperDocs"
import { ApplicationStatusBadge, formatDate } from "./StatusBadges"

export function VerifyEmailNotice() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
      <MailWarning className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-medium">Verify your email address</p>
        <p className="mt-0.5">
          Verify your email address before creating API applications. Check your inbox for the
          verification link.
        </p>
      </div>
    </div>
  )
}

export default function DeveloperTab() {
  const router = useRouter()
  const { vendor } = useVendorAuth()
  const emailUnverified = vendor?.isEmailVerified === false

  const [applications, setApplications] = useState<ApiApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [needsVerification, setNeedsVerification] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      setApplications(await apiAccessApi.listApplications())
    } catch (err) {
      setError(describeError(err, "Failed to load applications"))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const atLimit = applications.length >= MAX_APPLICATIONS_PER_VENDOR

  return (
    <Tabs defaultValue="applications" className="gap-4">
      <TabsList>
        <TabsTrigger value="applications">Applications</TabsTrigger>
        <TabsTrigger value="docs">Documentation</TabsTrigger>
      </TabsList>

      <TabsContent value="applications" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Create an application for each integration, then generate API keys to read the
            wholesale product catalog from your own server.
          </p>
          <Button
            onClick={() => setShowCreate(true)}
            disabled={atLimit || emailUnverified}
            title={
              atLimit
                ? `You can have at most ${MAX_APPLICATIONS_PER_VENDOR} API applications`
                : undefined
            }
          >
            <Plus className="mr-2 size-4" />
            New application
          </Button>
        </div>

        {emailUnverified || needsVerification ? <VerifyEmailNotice /> : null}

        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Active keys</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-10 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <KeyRound className="mx-auto mb-2 size-6 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      No applications yet. Create one to get your first API key.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((application) => (
                  <TableRow
                    key={application.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/dashboard/developer/${application.id}`)}
                  >
                    <TableCell>
                      <div className="font-medium">{application.name}</div>
                      {application.description ? (
                        <div className="max-w-md truncate text-xs text-muted-foreground">
                          {application.description}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                    <TableCell>{application.activeKeyCount ?? 0}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {formatDate(application.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Link href={`/dashboard/developer/${application.id}`}>Manage keys</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="docs">
        <DeveloperDocs />
      </TabsContent>

      <ApplicationFormDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onVerifyEmailRequired={() => setNeedsVerification(true)}
        onSaved={(application) => {
          setApplications((current) => [
            { ...application, activeKeyCount: application.activeKeyCount ?? 0 },
            ...current,
          ])
          router.push(`/dashboard/developer/${application.id}`)
        }}
      />
    </Tabs>
  )
}
