"use client"

import { useCallback, useEffect, useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/components/ui/use-toast"
import { adminCatalogApi } from "@/lib/adminCatalogApi"
import { describeError } from "@/lib/apiErrors"
import {
  ApplicationStatusBadge,
  formatDate,
} from "@/components/developer/StatusBadges"
import type {
  AdminApiApplication,
  ApplicationStatus,
  Pagination,
} from "@/app/types/apiAccess"

const PAGE_SIZE = 20

export default function AdminApiApplications() {
  const { toast } = useToast()

  const [applications, setApplications] = useState<AdminApiApplication[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "all">("all")
  const [vendorInput, setVendorInput] = useState("")
  const [vendorId, setVendorId] = useState("")
  const [page, setPage] = useState(1)

  const [target, setTarget] = useState<{
    application: AdminApiApplication
    next: ApplicationStatus
  } | null>(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVendorId(vendorInput.trim())
      setPage(1)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [vendorInput])

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await adminCatalogApi.listApplications({
        page,
        limit: PAGE_SIZE,
        status: statusFilter === "all" ? undefined : statusFilter,
        vendorId: vendorId || undefined,
      })
      setApplications(data.applications ?? [])
      setPagination(data.pagination ?? null)
    } catch (err) {
      setError(describeError(err, "Failed to load applications"))
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, vendorId])

  useEffect(() => {
    void load()
  }, [load])

  const confirm = async () => {
    if (!target) return
    setUpdating(true)
    try {
      await adminCatalogApi.setApplicationStatus(target.application.id, target.next)
      toast({
        title: target.next === "suspended" ? "Application suspended" : "Application reactivated",
        description: target.application.name,
        variant: "success",
      })
      setTarget(null)
      await load()
    } catch (err) {
      toast({ title: "Update failed", description: describeError(err), variant: "destructive" })
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm text-muted-foreground">
          Vendor API applications. Suspending one blocks every key under it immediately without
          deleting them.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={vendorInput}
              onChange={(event) => setVendorInput(event.target.value)}
              placeholder="Filter by vendor id"
              className="pl-8 sm:w-64"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as ApplicationStatus | "all")
              setPage(1)
            }}
          >
            <SelectTrigger className="sm:w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Application</TableHead>
              <TableHead className="hidden md:table-cell">Vendor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell">Active keys</TableHead>
              <TableHead className="hidden lg:table-cell">Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : applications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No API applications match these filters.
                </TableCell>
              </TableRow>
            ) : (
              applications.map((application) => (
                <TableRow key={application.id}>
                  <TableCell>
                    <div className="font-medium">{application.name}</div>
                    {application.description ? (
                      <div className="max-w-xs truncate text-xs text-muted-foreground">
                        {application.description}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="hidden font-mono text-xs md:table-cell">
                    <button
                      type="button"
                      className="hover:underline"
                      title="Filter by this vendor"
                      onClick={() => setVendorInput(application.vendorId)}
                    >
                      {application.vendorId}
                    </button>
                  </TableCell>
                  <TableCell>
                    <ApplicationStatusBadge status={application.status} />
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {application.activeKeyCount ?? 0}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                    {formatDate(application.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {application.status === "active" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTarget({ application, next: "suspended" })}
                      >
                        Suspend
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTarget({ application, next: "active" })}
                      >
                        Reactivate
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && pagination.pages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pagination.page} of {pagination.pages} · {pagination.total} applications
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.pages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !updating) setTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target?.next === "suspended" ? "Suspend this application?" : "Reactivate this application?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target?.next === "suspended"
                ? `Every key under "${target?.application.name}" will be rejected immediately. The vendor won't be able to create new keys until you reactivate it.`
                : `Keys under "${target?.application.name}" will work again and the vendor can create new keys.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={target?.next === "suspended" ? "destructive" : "default"}
              disabled={updating}
              onClick={(event) => {
                event.preventDefault()
                void confirm()
              }}
            >
              {updating ? "Saving..." : target?.next === "suspended" ? "Suspend" : "Reactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
