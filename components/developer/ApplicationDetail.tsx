"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Ban, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { apiAccessApi } from "@/lib/apiAccessApi"
import { describeError, isApiRequestError } from "@/lib/apiErrors"
import {
  MAX_ACTIVE_KEYS_PER_APPLICATION,
  type ApiApplication,
  type ApiKey,
  type ApiScope,
} from "@/app/types/apiAccess"
import { ApiScopeFields } from "./ApiScopes"
import { ApplicationFormDialog } from "./ApplicationFormDialog"
import { QuickStart } from "./DeveloperDocs"
import { SecretRevealDialog } from "./SecretRevealDialog"
import {
  ApplicationStatusBadge,
  KeyStatusBadge,
  formatDate,
  formatRelative,
} from "./StatusBadges"

function startOfTomorrow(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

export default function ApplicationDetail({ applicationId }: { applicationId: string }) {
  const router = useRouter()
  const { toast } = useToast()

  const [application, setApplication] = useState<ApiApplication | null>(null)
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null)

  const [editing, setEditing] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [showCreateKey, setShowCreateKey] = useState(false)
  const [keyName, setKeyName] = useState("")
  const [expiresOn, setExpiresOn] = useState("")
  const [keyScopes, setKeyScopes] = useState<ApiScope[]>([])
  const [keyFieldError, setKeyFieldError] = useState("")
  const [creatingKey, setCreatingKey] = useState(false)
  // Held in component state only. Never persisted anywhere.
  const [secret, setSecret] = useState<{ value: string; name: string } | null>(null)

  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null)
  const [revoking, setRevoking] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      const detail = await apiAccessApi.getApplication(applicationId)
      setApplication(detail.application)
      setKeys(detail.keys ?? [])
    } catch (err) {
      setError({
        message: describeError(err, "Failed to load application"),
        notFound: isApiRequestError(err) && err.status === 404,
      })
    } finally {
      setLoading(false)
    }
  }, [applicationId])

  useEffect(() => {
    void load()
  }, [load])

  const suspended = application?.status === "suspended"
  const activeKeys = keys.filter((key) => key.status === "active").length
  const atKeyLimit = activeKeys >= MAX_ACTIVE_KEYS_PER_APPLICATION
  const canCreateKey = !!application && !suspended && !atKeyLimit

  const openCreateKey = () => {
    setKeyName("")
    setExpiresOn("")
    setKeyScopes(application?.scopes?.length ? [...application.scopes] : ["catalog:read"])
    setKeyFieldError("")
    setShowCreateKey(true)
  }

  const handleCreateKey = async () => {
    const name = keyName.trim()
    if (!name) return setKeyFieldError("Key name is required")
    if (name.length > 100) return setKeyFieldError("Use 100 characters or fewer")
    if (keyScopes.length === 0) return setKeyFieldError("Choose at least one scope")

    let expiresAt: string | undefined
    if (expiresOn) {
      const date = new Date(`${expiresOn}T23:59:59`)
      if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
        return setKeyFieldError("Expiry must be in the future")
      }
      expiresAt = date.toISOString()
    }

    setCreatingKey(true)
    setKeyFieldError("")
    try {
      const allowed = application?.scopes ?? []
      const limited = keyScopes.length < allowed.length
      const created = await apiAccessApi.createKey(applicationId, {
        name,
        ...(expiresAt ? { expiresAt } : {}),
        ...(limited ? { scopes: keyScopes } : {}),
      })
      setShowCreateKey(false)
      setSecret({ value: created.secret, name: created.key.name })
      setKeys((current) => [created.key, ...current])
      setApplication((current) =>
        current
          ? { ...current, activeKeyCount: (current.activeKeyCount ?? 0) + 1 }
          : current
      )
    } catch (err) {
      if (isApiRequestError(err)) {
        if (err.status === 403) {
          setShowCreateKey(false)
          toast({
            title: "Application suspended",
            description: "This application is suspended, so new keys can't be created.",
            variant: "destructive",
          })
          void load()
          return
        }
        if (err.status === 400) {
          setKeyFieldError(describeError(err))
          return
        }
      }
      toast({
        title: "Could not create key",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setCreatingKey(false)
    }
  }

  const handleRevoke = async () => {
    if (!keyToRevoke) return
    setRevoking(true)
    try {
      const revoked = await apiAccessApi.revokeKey(applicationId, keyToRevoke.id)
      setKeys((current) =>
        current.map((key) => (key.id === revoked.id ? revoked : key))
      )
      setApplication((current) =>
        current
          ? {
              ...current,
              activeKeyCount: Math.max(0, (current.activeKeyCount ?? 1) - 1),
            }
          : current
      )
      toast({
        title: "Key revoked",
        description: `${keyToRevoke.name} will stop working on its next request.`,
        variant: "success",
      })
      setKeyToRevoke(null)
    } catch (err) {
      toast({
        title: "Revoke failed",
        description: describeError(err),
        variant: "destructive",
      })
    } finally {
      setRevoking(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await apiAccessApi.deleteApplication(applicationId)
      toast({
        title: "Application deleted",
        description: "Its keys no longer work.",
        variant: "success",
      })
      router.replace("/dashboard/developer")
    } catch (err) {
      toast({
        title: "Delete failed",
        description: describeError(err),
        variant: "destructive",
      })
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/developer">
            <ArrowLeft className="mr-2 size-4" /> Back to applications
          </Link>
        </Button>
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error?.notFound ? "Application not found." : error?.message || "Something went wrong."}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dashboard/developer">
            <ArrowLeft className="mr-2 size-4" /> Applications
          </Link>
        </Button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold">{application.name}</h2>
              <ApplicationStatusBadge status={application.status} />
            </div>
            {application.description ? (
              <p className="mt-1 text-sm text-muted-foreground">{application.description}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {application.scopes.map((scope) => (
                <Badge key={scope} variant="outline" className="font-mono">
                  {scope}
                </Badge>
              ))}
              <span>{application.rateLimitPerMinute} requests / minute</span>
              <span>Created {formatDate(application.createdAt)}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 size-4" /> Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowDelete(true)}>
              <Trash2 className="mr-2 size-4 text-destructive" /> Delete
            </Button>
          </div>
        </div>
      </div>

      {suspended ? (
        <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <Ban className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">This application is suspended</p>
            <p className="mt-0.5">
              An admin has blocked it. Every key below is rejected and you can&rsquo;t create
              new keys. Contact support if you think this is a mistake.
            </p>
          </div>
        </div>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold">API keys</h3>
            <p className="text-xs text-muted-foreground">
              {activeKeys} of {MAX_ACTIVE_KEYS_PER_APPLICATION} active keys used. To rotate a
              key, create a new one, switch your integration over, then revoke the old one.
            </p>
          </div>
          <Button onClick={openCreateKey} disabled={!canCreateKey}>
            <Plus className="mr-2 size-4" /> Create key
          </Button>
        </div>

        {atKeyLimit && !suspended ? (
          <p className="text-xs text-muted-foreground">
            An application can have at most {MAX_ACTIVE_KEYS_PER_APPLICATION} active keys.
            Revoke one first.
          </p>
        ) : null}

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Last used</TableHead>
                <TableHead className="hidden md:table-cell">Expires</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                    No keys yet. Create one to start calling the API.
                  </TableCell>
                </TableRow>
              ) : (
                keys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium">
                      <p>{key.name}</p>
                      <p className="mt-1 font-mono text-[11px] font-normal text-muted-foreground">
                        {(key.scopes ?? []).join(" · ") || "—"}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{key.prefix}…</TableCell>
                    <TableCell>
                      <KeyStatusBadge status={key.status} />
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {formatRelative(key.lastUsedAt)}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {key.expiresAt ? formatDate(key.expiresAt) : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      {key.status === "active" && !suspended ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setKeyToRevoke(key)}
                        >
                          Revoke
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {key.revokedAt ? `Revoked ${formatDate(key.revokedAt)}` : "—"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">
          &ldquo;Last used&rdquo; is refreshed at most every 5 minutes, so treat it as
          approximate.
        </p>
      </section>

      <QuickStart />

      <ApplicationFormDialog
        open={editing}
        application={application}
        onOpenChange={setEditing}
        onSaved={(updated) =>
          setApplication((current) => ({
            ...(current as ApiApplication),
            ...updated,
            activeKeyCount: updated.activeKeyCount ?? current?.activeKeyCount,
          }))
        }
      />

      <Dialog open={showCreateKey} onOpenChange={(open) => !creatingKey && setShowCreateKey(open)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>
              The full key is shown once after it is created.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="key-name">Name</Label>
              <Input
                id="key-name"
                value={keyName}
                maxLength={100}
                placeholder="production server"
                onChange={(event) => setKeyName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="key-expires">Expires on (optional)</Label>
              <Input
                id="key-expires"
                type="date"
                min={startOfTomorrow()}
                value={expiresOn}
                onChange={(event) => setExpiresOn(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Leave empty for a key that never expires.</p>
            </div>
            <div className="space-y-2">
              <Label>Scopes</Label>
              <ApiScopeFields
                idPrefix="key-scope"
                available={application?.scopes}
                selected={keyScopes}
                onChange={setKeyScopes}
              />
              <p className="text-xs text-muted-foreground">
                Leave every scope selected to give this key everything the application
                allows. Uncheck one to make a narrower key.
              </p>
              {keyScopes.includes("orders:write") ? (
                <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  This key can spend the funded wallet balance with no confirmation and
                  no spend limit. Use it only on a server, and revoke it if it leaks.
                  A read-only key is safer for anything that only needs to look up orders.
                </p>
              ) : null}
            </div>
            {keyFieldError ? <p className="text-sm text-destructive">{keyFieldError}</p> : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateKey(false)} disabled={creatingKey}>
              Cancel
            </Button>
            <Button onClick={() => void handleCreateKey()} disabled={creatingKey}>
              {creatingKey ? "Creating..." : "Create key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SecretRevealDialog
        secret={secret?.value ?? null}
        keyName={secret?.name}
        onClose={() => setSecret(null)}
      />

      <AlertDialog
        open={!!keyToRevoke}
        onOpenChange={(open) => {
          if (!open && !revoking) setKeyToRevoke(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this key?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{keyToRevoke?.name}&rdquo; ({keyToRevoke?.prefix}…) stops working on the
              next request. This can&rsquo;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revoking}
              onClick={(event) => {
                event.preventDefault()
                void handleRevoke()
              }}
            >
              {revoking ? "Revoking..." : "Revoke key"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={showDelete}
        onOpenChange={(open) => {
          if (!open && !deleting) setShowDelete(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes &ldquo;{application.name}&rdquo; and every key under it. Those keys
              stop working immediately, and any integration using them will start failing.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault()
                void handleDelete()
              }}
            >
              {deleting ? "Deleting..." : "Delete application"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
