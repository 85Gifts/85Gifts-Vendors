"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const API_HOST = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "https://<api-host>"

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="relative rounded-lg border bg-muted/50">
      {label ? (
        <div className="border-b px-3 py-1.5 text-xs font-medium text-muted-foreground">
          {label}
        </div>
      ) : null}
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="absolute right-1 top-1 size-7"
        onClick={() => void copy()}
        aria-label="Copy code"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
      <pre className="overflow-x-auto p-3 pr-10 text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

const CURL_EXAMPLE = `curl "${API_HOST}/v1/catalog/products?sort=price_asc&limit=20" \\
  -H "Authorization: Bearer 85g_your_key_here"`

const NODE_EXAMPLE = `// Node 18+. Run on the server, never in a browser.
const res = await fetch("${API_HOST}/v1/catalog/products?limit=20", {
  headers: { Authorization: \`Bearer \${process.env.CATALOG_API_KEY}\` },
});
const { data } = await res.json();`

const SYNC_EXAMPLE = `let cursor = loadSavedCursor(); // null on first run = full sync
let hasMore = true;
while (hasMore) {
  const qs = cursor ? \`?cursor=\${encodeURIComponent(cursor)}\` : "";
  const { data } = await callApi(\`/v1/catalog/changes\${qs}\`);
  for (const item of data.items) {
    "deleted" in item ? removeLocal(item.id) : upsertLocal(item);
  }
  if (data.nextCursor) { cursor = data.nextCursor; saveCursor(cursor); }
  hasMore = data.hasMore;
}`

const RESPONSE_EXAMPLE = `{
  "success": true,
  "data": {
    "products": [
      {
        "id": "cotton-tee-a1b2c3",
        "name": "Cotton Tee",
        "category": { "id": "66e0...", "name": "Apparel" },
        "wholesalePrice": 5000,
        "currency": "NGN",
        "availability": "available",
        "variants": [
          { "sku": "TEE-M-BLK", "size": "M", "color": "Black", "images": [], "wholesalePrice": 5000 }
        ]
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
  }
}`

const ENDPOINTS = [
  { path: "/v1/catalog/products", note: "List products. Filter with q, category, tags, minPrice, maxPrice, availability; sort and paginate." },
  { path: "/v1/catalog/products/:id", note: "Get one product by its slug id." },
  { path: "/v1/catalog/categories", note: "Categories that contain at least one published product." },
  { path: "/v1/catalog/changes", note: "Changes feed. Use since or cursor to keep a local copy in sync." },
]

const ORDER_ENDPOINTS = [
  { method: "POST", path: "/v1/orders/quote", scope: "orders:read", note: "Dry run. Wholesale total and whether the wallet covers it. Charges nothing." },
  { method: "POST", path: "/v1/orders", scope: "orders:write", note: "Place an order. The wholesale total is debited at once." },
  { method: "GET", path: "/v1/orders", scope: "orders:read", note: "List your API orders. Filter with status or reference." },
  { method: "GET", path: "/v1/orders/:id", scope: "orders:read", note: "One order, including the tracking number once it is dispatched." },
  { method: "POST", path: "/v1/orders/:id/cancel", scope: "orders:write", note: "Cancel before dispatch and refund the wallet." },
  { method: "GET", path: "/v1/wallet", scope: "orders:read", note: "Funded balance that orders can spend." },
]

const ORDER_EXAMPLE = `const res = await fetch("${API_HOST}/v1/orders", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.ORDERS_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    reference: "SHOP-1042",
    recipient: { name: "Ada Okonkwo", email: "ada@example.com", phone: "08012345678" },
    deliveryAddress: { line1: "10 Example Street", city: "Ikeja", state: "Lagos" },
    items: [{ productId: "cotton-tee-a1b2c3", variantSku: "TEE-XL-BLK", quantity: 2 }],
  }),
});
const { data } = await res.json();`

const ERRORS = [
  ["401", "API_KEY_REQUIRED", "No key was sent"],
  ["401", "INVALID_API_KEY", "Malformed or unknown key (dashboard tokens are rejected)"],
  ["401", "API_KEY_REVOKED", "The key was revoked"],
  ["401", "API_KEY_EXPIRED", "The key passed its expiry"],
  ["403", "API_APPLICATION_SUSPENDED", "The application was suspended by an admin"],
  ["403", "INSUFFICIENT_SCOPE", "The key lacks the scope for this route"],
  ["400", "VALIDATION_ERROR", "Bad query. The message names the field"],
  ["404", "NOT_FOUND", "Unknown product or route"],
  ["422", "PRODUCT_UNAVAILABLE", "Unpublished, removed, or marked unavailable"],
  ["409", "REFERENCE_CONFLICT", "That reference was already used with a different order"],
  ["409", "ORDER_NOT_CANCELLABLE", "The order was already dispatched or cancelled"],
  ["402", "INSUFFICIENT_BALANCE", "The funded wallet balance cannot cover the wholesale total"],
  ["429", "RATE_LIMIT_EXCEEDED", "Over the application's per-minute limit"],
]

/** Short panel shown beside the key list. */
export function QuickStart() {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold">Quick start</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Send your key from your own server on every request. Never put a key in browser or
          app code.
        </p>
      </div>
      <CodeBlock label="cURL" code={CURL_EXAMPLE} />
      <CodeBlock label="Node.js" code={NODE_EXAMPLE} />
      <p className="text-xs text-muted-foreground">
        You can also send the key as an <code>X-API-Key</code> header. Prices are wholesale
        prices in NGN; charge your own customers whatever you like. To place orders, turn on{" "}
        <code>orders:write</code> and create a new key. That key spends the funded wallet
        balance. The docs tab lists the order endpoints.
      </p>
    </section>
  )
}

/** Full documentation page content. */
export function DeveloperDocs() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Catalog API</h2>
        <p className="text-sm text-muted-foreground">
          A read-only product catalog curated by the platform. Create an application, create a
          key, then call the API from your own server. Prices are wholesale prices in NGN.
        </p>
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Server-to-server only.</strong> Browser calls from unlisted origins are
          blocked by CORS, and a key in client code is exposed to anyone who opens dev tools.
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Authentication</h3>
        <p className="text-sm text-muted-foreground">
          Send your key on every request using either header. A dashboard login token is not an
          API key and is rejected.
        </p>
        <CodeBlock code={`Authorization: Bearer 85g_your_key_here\n# or\nX-API-Key: 85g_your_key_here`} />
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Endpoints</h3>
        <p className="text-sm text-muted-foreground">
          Catalog endpoints need the <code>catalog:read</code> scope. Ordering is separate
          and is off until you turn on <code>orders:read</code> or <code>orders:write</code>.
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <tbody>
              {ENDPOINTS.map((endpoint) => (
                <tr key={endpoint.path} className="border-b last:border-0 align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                    <Badge variant="outline" className="mr-2">GET</Badge>
                    {endpoint.path}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{endpoint.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Orders API</h2>
        <p className="text-sm text-muted-foreground">
          Your server buys catalog products at live wholesale and the platform ships them to
          your customer. The wholesale total is debited from your funded wallet balance when
          the order is placed. Sales earnings cannot be spent, and money reserved for a
          pending withdrawal is excluded. There is no payment link and no delivery fee.
        </p>
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>orders:write spends money.</strong> A key with it can drain the funded
          balance with no confirmation and no spend limit. Keep it on a server, and revoke
          it if it leaks. A key that only needs to look up orders should have{" "}
          <code>orders:read</code> and not <code>orders:write</code>.
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <tbody>
              {ORDER_ENDPOINTS.map((endpoint) => (
                <tr key={endpoint.path} className="border-b last:border-0 align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                    <Badge variant="outline" className="mr-2">{endpoint.method}</Badge>
                    {endpoint.path}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    <span className="font-mono text-xs">{endpoint.scope}</span>
                    {" · "}
                    {endpoint.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Send your own <code>reference</code>. The same reference and body again returns
            the original order and does not debit twice. The same reference with a different
            body returns <code>409 REFERENCE_CONFLICT</code>.
          </li>
          <li>
            Cancel with <code>POST /v1/orders/:id/cancel</code> only before the platform
            dispatches the order. The wallet is refunded once. After dispatch the platform
            cancels it, which also refunds the wallet.
          </li>
          <li>
            Delivery pays you nothing here. Your margin is what you charged your own customer.
          </li>
          <li>
            There are no webhooks. Poll <code>GET /v1/orders/:id</code> every few minutes.
            A tracking number appears on the order once it is dispatched.
          </li>
          <li>
            New scopes do not upgrade keys you already created. Create a new key after you
            add <code>orders:read</code> or <code>orders:write</code> to an application.
          </li>
        </ul>
        <CodeBlock label="Place an order" code={ORDER_EXAMPLE} />
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Example</h3>
        <CodeBlock label="cURL" code={CURL_EXAMPLE} />
        <CodeBlock label="Node.js" code={NODE_EXAMPLE} />
        <CodeBlock label="Response" code={RESPONSE_EXAMPLE} />
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Keeping a local copy in sync</h3>
        <p className="text-sm text-muted-foreground">
          Prefer the changes feed over re-listing the whole catalog. Each item is a full product,
          or <code>{`{ id, deleted: true, updatedAt }`}</code> for a product that was unpublished
          or archived. Delete those from your copy.
        </p>
        <CodeBlock code={SYNC_EXAMPLE} />
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Rate limits and caching</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Each application is limited per minute (60 by default). Responses include{" "}
            <code>RateLimit-Limit</code>, <code>RateLimit-Remaining</code>, and{" "}
            <code>RateLimit-Reset</code> headers.
          </li>
          <li>
            Responses are cacheable for 30 seconds and carry an <code>ETag</code>. Send{" "}
            <code>If-None-Match</code> to get a cheap <code>304 Not Modified</code>.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Errors</h3>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {ERRORS.map(([status, code, meaning]) => (
                <tr key={code} className="border-b last:border-0">
                  <td className="px-3 py-2">{status}</td>
                  <td className="px-3 py-2 font-mono text-xs">{code}</td>
                  <td className="px-3 py-2 text-muted-foreground">{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          Errors look like <code>{`{ "success": false, "error": { "message", "code" } }`}</code>.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold">Limits</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Up to 10 applications per vendor and 5 active keys per application.</li>
          <li>Verify your email address before creating an application.</li>
          <li>Search (<code>q</code>) is a simple text match, not ranked full-text search.</li>
        </ul>
      </section>
    </div>
  )
}
