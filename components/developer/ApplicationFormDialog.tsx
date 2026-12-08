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
import type { ApiApplication } from "@/app/types/apiAccess"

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
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      setName(application?.name ?? "")
      setDescription(application?.description ?? "")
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
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      const saved = application
        ? await apiAccessApi.updateApplication(application.id, {
            name: trimmedName,
            description: trimmedDescription,
          })
        : await apiAccessApi.createApplication({
            name: trimmedName,
            ...(trimmedDescription ? { description: trimmedDescription } : {}),
          })
      onOpenChange(false)
      onSaved(saved)
      toast({
        title: editing ? "Application updated" : "Application created",
        description: saved.name,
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
      <DialogContent className="sm:max-w-lg">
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
