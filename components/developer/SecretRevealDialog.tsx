"use client"

import { useState } from "react"
import { AlertTriangle, Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

/**
 * Shows a freshly created API key secret exactly once.
 * - The secret lives only in the parent's component state (never storage).
 * - The dialog cannot be dismissed until the user confirms they saved it.
 */
export function SecretRevealDialog({
  secret,
  keyName,
  onClose,
}: {
  secret: string | null
  keyName?: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const open = secret !== null

  const handleClose = () => {
    setCopied(false)
    setConfirmed(false)
    onClose()
  }

  const copy = async () => {
    if (!secret) return
    try {
      await navigator.clipboard.writeText(secret)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing is only possible through the confirmation button.
        if (!next && confirmed) handleClose()
      }}
    >
      <DialogContent
        className="sm:max-w-xl"
        onEscapeKeyDown={(event) => {
          if (!confirmed) event.preventDefault()
        }}
        onInteractOutside={(event) => event.preventDefault()}
        showCloseButton={confirmed}
      >
        <DialogHeader>
          <DialogTitle>Your new API key{keyName ? `: ${keyName}` : ""}</DialogTitle>
          <DialogDescription>
            Copy this key now. For security it will not be shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              You won&rsquo;t see this key again. If you lose it, create a new key and revoke
              this one. Keep it on your server and never put it in browser code.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <code
              data-testid="api-key-secret"
              className="min-w-0 flex-1 break-all rounded-md border bg-muted px-3 py-2 font-mono text-sm"
            >
              {secret}
            </code>
            <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="secret-saved"
              checked={confirmed}
              onCheckedChange={(value) => setConfirmed(value === true)}
            />
            <Label htmlFor="secret-saved" className="text-sm font-normal">
              I&rsquo;ve saved this key somewhere safe
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" disabled={!confirmed} onClick={handleClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
