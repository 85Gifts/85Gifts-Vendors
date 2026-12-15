"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { apiAccessApi } from "@/lib/apiAccessApi"
import { describeError, isApiRequestError } from "@/lib/apiErrors"
import { ApiScopeFields } from "@/components/developer/ApiScopes"
import type { ApiApplication, ApiScope } from "@/app/types/apiAccess"

/** Create (no `application`) or edit (with `application`) an API application. */
export function ApplicationFormDialog({
  open,
  application,
  onOpenChange,
  onSaved,
  onVerifyEmailRequired,
}: {
  open: boolean
  application?: ApiApplication | null
  onOpenChange: (open: boolean) => void
  onSaved: (application: ApiApplication) => void
  /** Called when the backend says the vendor must verify their email first. */
  onVerifyEmailRequired?: () => void
}) {
  const { toast } = useToast()
  const editing = Boolean(application)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [scopes, setScopes] = useState<ApiScope[]>(["catalog:read"])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      setName(application?.name ?? "")
      setDescription(application?.description ?? "")
      setScopes(
        application?.scopes?.length ? [...application.scopes] : ["catalog:read"]
      )
      setErrors({})
    }
  }, [open, application])

  const submit = async () => {
    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    const nextErrors: Record<string, string> = {}
    if (!trimmedName) nextErrors.name = "Name is required"
    else if (trimmedName.length > 100) nextErrors.name = "Use 100 characters or fewer"
    if (trimmedDescription.length > 500) {
      nextErrors.description = "Use 500 characters or fewer"
    }
    if (scopes.length === 0) nextErrors.scopes = "Choose at least one scope"
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const previous = application?.scopes ?? []
    const added = scopes.filter((scope) => !previous.includes(scope))
    const removed = previous.filter((scope) => !scopes.includes(scope))

    setSaving(true)
    try {
      const saved = application
        ? await apiAccessApi.updateApplication(application.id, {
            name: trimmedName,
            description: trimmedDescription,
            scopes,
          })
        : await apiAccessApi.createApplication({
            name: trimmedName,
            scopes,
            ...(trimmedDescription ? { description: trimmedDescription } : {}),
          })
      onOpenChange(false)
      onSaved(saved)
      const scopeNote =
        editing && added.length > 0
          ? " Existing keys keep their previous scopes. Create a new key to use the ones you added."
          : editing && removed.length > 0
            ? " Removed scopes stop working on existing keys the next time they are used."
            : ""
      toast({
        title: editing ? "Application updated" : "Application created",
        description: `${saved.name}.${scopeNote}`,
        variant: "success",
      })
    } catch (error) {
      if (isApiRequestError(error)) {
        if (error.status === 403 && error.code === "FORBIDDEN" && !editing) {
          onOpenChange(false)
          onVerifyEmailRequired?.()
          return
        }
        if (error.status === 409) {
          setErrors({ name: "You already have an application with this name" })
          return
        }
        if (error.fieldErrors.length > 0) {
          setErrors(
            Object.fromEntries(error.fieldErrors.map((item) => [item.field, item.message]))
          )
          return
        }
      }
      toast({
        title: editing ? "Update failed" : "Could not create application",
        description: describeError(error),
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit application" : "New application"}</DialogTitle>
          <DialogDescription>
            An application represents one integration, for example &ldquo;My Shopify
            store&rdquo;. You create API keys inside it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="application-name">Name</Label>
            <Input
              id="application-name"
              value={name}
              maxLength={100}
              placeholder="My Shopify store"
              onChange={(event) => setName(event.target.value)}
            />
            {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="application-description">Description (optional)</Label>
            <Textarea
              id="application-description"
              value={description}
              maxLength={500}
              rows={3}
              placeholder="Syncs wholesale products"
              onChange={(event) => setDescription(event.target.value)}
            />
            {errors.description ? (
              <p className="text-xs text-destructive">{errors.description}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Scopes</Label>
            <ApiScopeFields
              idPrefix="application-scope"
              selected={scopes}
              onChange={setScopes}
            />
            {scopes.includes("orders:write") ? (
              <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                A key with <span className="font-mono">orders:write</span> can spend the
                funded wallet balance with no confirmation and no spend limit. Keep that
                key on a server. Sales earnings cannot be spent this way. Adding the
                scope does not upgrade keys you already created.
              </p>
            ) : null}
            {editing ? (
              <p className="text-xs text-muted-foreground">
                Removing a scope takes effect on existing keys at their next request.
                Adding a scope does not. Create a new key to use a scope you add.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                These are the most any key under this application can do. Order scopes
                are off unless you turn them on.
              </p>
            )}
            {errors.scopes ? <p className="text-xs text-destructive">{errors.scopes}</p> : null}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Create application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
