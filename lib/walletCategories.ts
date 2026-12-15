export const WALLET_CATEGORY_LABELS: Record<string, string> = {
  sale: "Sale",
  refund: "Refund",
  withdrawal: "Withdrawal",
  funding: "Funding",
  bonus: "Bonus",
  adjustment: "Adjustment",
  fee: "Fee",
  reversal: "Reversal",
  catalog_order: "Catalog order",
  catalog_order_refund: "Catalog order refund",
}

export const WALLET_CATEGORY_FILTERS = [
  "all",
  ...Object.keys(WALLET_CATEGORY_LABELS),
]

export function walletCategoryLabel(category?: string): string {
  if (!category) return "—"
  return WALLET_CATEGORY_LABELS[category] ?? category.replaceAll("_", " ")
}
