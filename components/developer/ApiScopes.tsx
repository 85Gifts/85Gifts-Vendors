"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import type { ApiScope } from "@/app/types/apiAccess"

export const API_SCOPE_OPTIONS: {
  id: ApiScope
  title: string
  detail: string
}[] = [
  {
    id: "catalog:read",
    title: "Read catalog",
    detail: "List and sync wholesale products.",
  },
  {
    id: "orders:read",
    title: "Read orders",
    detail: "Quote an order, read orders, and read the spendable wallet balance.",
  },
  {
    id: "orders:write",
    title: "Place orders",
    detail: "Place and cancel orders. Each order is paid at once from the funded wallet balance.",
  },
]

export function ApiScopeFields({
  available,
  selected,
  onChange,
  idPrefix,
}: {
  /** When set, only these scopes can be chosen. */
  available?: ApiScope[]
  selected: ApiScope[]
  onChange: (next: ApiScope[]) => void
  idPrefix: string
}) {
  const options = API_SCOPE_OPTIONS.filter(
    (option) => !available || available.includes(option.id)
  )

  const toggle = (scope: ApiScope, checked: boolean) => {
    onChange(
      checked
        ? API_SCOPE_OPTIONS.map((option) => option.id).filter(
            (id) => selected.includes(id) || id === scope
          )
        : selected.filter((id) => id !== scope)
    )
  }

  return (
    <div className="space-y-3">
      {options.map((option) => {
        const inputId = `${idPrefix}-${option.id}`
        return (
          <div key={option.id} className="flex items-start gap-3">
            <Checkbox
              id={inputId}
              className="mt-0.5"
              checked={selected.includes(option.id)}
              onCheckedChange={(checked) => toggle(option.id, checked === true)}
            />
            <div className="space-y-0.5">
              <Label htmlFor={inputId} className="font-medium">
                {option.title}
                <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                  {option.id}
                </span>
              </Label>
              <p className="text-xs text-muted-foreground">{option.detail}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
