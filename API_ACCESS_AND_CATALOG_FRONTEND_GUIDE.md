# API Access & Catalog — Frontend Integration Guide

This guide covers the first "API as a service" offering: a **public product catalog** that vendors can read over an API using their own API keys.

Five surfaces, three audiences (vendors, admins, and vendors' own servers):

| Surface | Who uses it | Auth | Base path |
| :--- | :--- | :--- | :--- |
| **API Access** (applications & keys) | Vendors, in the vendor dashboard | Vendor Bearer token | `/api/vendors/api-access` |
| **Catalog browsing** | Vendors, in the vendor dashboard | Vendor Bearer token | `/api/vendors/catalog` |
| **Catalog curation** | Admins, in the admin dashboard | Admin Bearer token | `/api/admin/catalog` |
| **API oversight** | Admins, in the admin dashboard | Admin Bearer token | `/api/admin/api-access` |
| **Public Catalog API** | Vendors' own servers / apps (not your frontend) | API key | `/v1/catalog` |

How the pieces fit together:

```text
Admin curates products ──> Catalog (the shared pool)
                                  ▲
Vendor creates an Application ──> creates an API Key ──> their server calls /v1/catalog/* with the key
```

- The **catalog is platform-owned**. Vendors do not upload to it. Admins curate it, and every vendor with a key can read it.
- A vendor creates one or more **applications** (one per integration, e.g. "My Shopify store"), then one or more **keys** per application.
- Prices in the catalog are **wholesale prices**. Vendors charge their own customers whatever they like.

> **Important:** `/v1/*` is for **server-to-server** calls. Do not call it from a browser or put a key in frontend code. Browser calls from unlisted origins are blocked by CORS, and a key in client code is exposed to anyone. The vendor dashboard only manages keys; it never uses one.

---

## 1. Conventions

### Base URL

Use your API host, for example `https://<api-host>`. Note that the public API lives at the **root** (`/v1/...`), not under `/api`.

### Success envelope (everywhere)

```json
{ "success": true, "data": { } }
```

### Error envelopes — there are two shapes

This codebase returns errors in two shapes. Handle both with one helper (see [section 9](#9-error-handling-helper)).

**Shape A — request validation and authentication failures** (bad body/query/params, missing or invalid dashboard token):

```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [{ "field": "name", "message": "Name is required" }]
}
```

**Shape B — business-rule errors** (not found, conflict, forbidden, limits) **and every `/v1` error**:

```json
{
  "success": false,
  "error": { "message": "Application not found", "code": "NOT_FOUND" }
}
```

Which one you get depends on where the request failed, so always read both `message`/`code` and `error.message`/`error.code`.

### Dashboard authentication

```http
Authorization: Bearer <access_token>
```

Missing, expired, or wrong-role tokens return Shape A with `401 TOKEN_REQUIRED`, `401 TOKEN_EXPIRED`, `401 INVALID_TOKEN`, or `403 INSUFFICIENT_PERMISSIONS` (or `403 FORBIDDEN` on admin routes). Use your existing refresh-token flow on `TOKEN_EXPIRED`.

### Formats

- Dates are ISO 8601 strings.
- Application and key IDs are MongoDB ObjectId strings.
- Catalog product IDs are **slugs** such as `ceramic-mug-a1b2c3`. They are stable and never change, even if the name is edited.
- `wholesalePrice` is a plain number in `NGN`. The admin template uses `3500` for a mug.

---

## 2. TypeScript Types

```typescript
// ---------- Shared ----------
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ---------- API access ----------
export type ApiScope = 'catalog:read' | 'orders:read' | 'orders:write';
export type ApplicationStatus = 'active' | 'suspended';
export type ApiKeyStatus = 'active' | 'revoked' | 'expired';

export interface ApiApplication {
  id: string;
  name: string;
  description: string;
  status: ApplicationStatus;
  scopes: ApiScope[];
  rateLimitPerMinute: number;     // read-only, shown to the vendor
  activeKeyCount?: number;        // present on list/get/create/update
  createdAt: string;
  updatedAt: string;
}

export interface AdminApiApplication extends ApiApplication {
  vendorId: string;
}

export interface ApiKey {
  id: string;
  applicationId: string;
  name: string;
  prefix: string;                 // e.g. "85g_ab12cd34" — safe to display
  scopes: ApiScope[];
  status: ApiKeyStatus;           // 'expired' is computed from expiresAt
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface CreateApplicationBody {
  name: string;                   // 1–100 chars, unique per vendor (case-insensitive)
  description?: string;           // max 500
}
export type UpdateApplicationBody = Partial<CreateApplicationBody>; // at least one field

export interface CreateKeyBody {
  name: string;                   // 1–100 chars
  expiresAt?: string;             // ISO date, must be in the future
}

export interface CreatedKeyResponse {
  key: ApiKey;
  secret: string;                 // full key — returned ONCE, never retrievable again
  message: string;
}

// ---------- Catalog ----------
export type CatalogStatus = 'draft' | 'published' | 'archived';
export type CatalogAvailability = 'available' | 'unavailable';

export interface CatalogVariant {
  sku?: string;
  size?: string;
  color?: string;
  images: string[];
  wholesalePrice: number;         // always resolved: variant override, else the product price
}

export interface CatalogProduct {
  id: string;                     // slug
  name: string;
  description: string;
  category: { id: string; name: string } | null; // null if the category was deleted
  images: string[];
  tags: string[];
  wholesalePrice: number;
  currency: 'NGN';
  availability: CatalogAvailability;
  variants: CatalogVariant[];
  createdAt: string;
  updatedAt: string;
}

/** Admin view: the public shape plus lifecycle fields. */
export interface AdminCatalogProduct extends CatalogProduct {
  status: CatalogStatus;
  publishedAt: string | null;     // set the first time it is published
  createdBy: string;              // admin id
  updatedBy: string | null;
}

export interface CatalogVariantInput {
  sku?: string;                   // max 100, unique across the whole catalog
  size?: string;                  // max 50
  color?: string;                 // max 50
  images?: string[];              // http(s) URLs, max 10
  wholesalePrice?: number;        // optional override, > 0
}
// A variant needs at least one of sku, size, or color.

export interface CreateCatalogProductBody {
  name: string;                   // 1–200
  description?: string;           // max 2000
  categoryId: string;             // a *product* category id
  images?: string[];              // http(s) URLs, max 10
  tags?: string[];                // max 20, each max 50
  variants?: CatalogVariantInput[]; // max 100
  wholesalePrice: number;         // > 0 — default price, used by variants without their own
  currency?: 'NGN';
  availability?: CatalogAvailability; // default 'available'
  status?: 'draft' | 'published';     // default 'draft'
}

/** Same fields, all optional, at least one required. `status` is changed via its own endpoint. */
export type UpdateCatalogProductBody = Partial<Omit<CreateCatalogProductBody, 'status'>>;

export interface AdminCatalogListQuery {
  page?: number;                  // default 1
  limit?: number;                 // 1–100, default 20
  status?: CatalogStatus;
  availability?: CatalogAvailability;
  category?: string;              // category id
  search?: string;                // matches name, tags, variant sku
}

// ---------- Bulk import ----------
export interface CatalogBulkError {
  rows: number[];                 // CSV line numbers
  name: string;
  message: string;
}

export interface CatalogBulkResult {
  dryRun: boolean;
  created: number;
  failed: number;
  products: { id: string; name: string }[];   // created (real run)
  ready: { name: string; rows: number[] }[];  // would be created (dry run)
  errors: CatalogBulkError[];
}

// ---------- Public API (/v1) ----------
export interface CatalogListResponse {
  products: CatalogProduct[];
  pagination: Pagination;
}

export interface CatalogCategory {
  id: string;
  name: string;
  productCount: number;
}

export interface CatalogRemoved {
  id: string;
  deleted: true;
  updatedAt: string;
}

export interface CatalogChangesResponse {
  items: (CatalogProduct | CatalogRemoved)[];
  nextCursor: string | null;
  hasMore: boolean;
}
```

---

## 3. Vendor Dashboard — API Access

All routes require a **vendor** token. A vendor only ever sees their own applications; another vendor's ID returns `404 NOT_FOUND`.

### 3.1 List applications

`GET /api/vendors/api-access/applications`

```json
{
  "success": true,
  "data": {
    "applications": [
      {
        "id": "66f1...",
        "name": "My Shopify store",
        "description": "",
        "status": "active",
        "scopes": ["catalog:read"],
        "rateLimitPerMinute": 60,
        "activeKeyCount": 2,
        "createdAt": "2026-12-08T10:00:00.000Z",
        "updatedAt": "2026-12-08T10:00:00.000Z"
      }
    ]
  }
}
```

### 3.2 Create application

`POST /api/vendors/api-access/applications`

```json
{
  "name": "My Shopify store",
  "description": "Syncs wholesale products",
  "scopes": ["catalog:read", "orders:read", "orders:write"]
}
```

`scopes` is optional and defaults to `["catalog:read"]`. It is the most that any key under the application can do:

| Scope | Allows | Notes |
| :--- | :--- | :--- |
| `catalog:read` | Read the catalog through `/v1/catalog/*` | Default |
| `orders:read` | Quote and read orders, read the wallet balance | |
| `orders:write` | **Place and cancel orders. Orders are paid from the vendor's wallet.** | Never granted by default. Make the vendor opt in with a clear warning |

`201` → `data.application` (an `ApiApplication`, `activeKeyCount: 0`).

| Status | Code | Meaning / suggested UI |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` (Shape A) | Field errors under `errors[]` |
| 400 | `VALIDATION_ERROR` (Shape B) | "You can have at most 10 API applications" |
| 403 | `FORBIDDEN` | "Verify your email address before creating API applications" — show a verify-email prompt |
| 409 | `CONFLICT` | "You already have an application with this name" |

### 3.3 Get application (with its keys)

`GET /api/vendors/api-access/applications/:applicationId`

```json
{
  "success": true,
  "data": {
    "application": { "id": "66f1...", "name": "My Shopify store", "status": "active", "activeKeyCount": 1, "...": "..." },
    "keys": [
      {
        "id": "66f2...",
        "applicationId": "66f1...",
        "name": "production server",
        "prefix": "85g_ab12cd34",
        "scopes": ["catalog:read"],
        "status": "active",
        "lastUsedAt": "2026-12-08T11:20:00.000Z",
        "expiresAt": null,
        "revokedAt": null,
        "createdAt": "2026-12-08T10:05:00.000Z"
      }
    ]
  }
}
```

### 3.4 Update application

`PATCH /api/vendors/api-access/applications/:applicationId`

```json
{ "name": "Renamed", "description": "New description", "scopes": ["catalog:read", "orders:read"] }
```

Send at least one field. Returns `data.application`. Same `409 CONFLICT` for a duplicate name.

Changing `scopes` affects keys differently depending on direction:

- **Removing a scope** takes effect on existing keys on their next request.
- **Adding a scope** does **not** upgrade existing keys, because each key keeps the scopes it was created with. The vendor must create a new key to use the new scope. Tell them so in the UI.

### 3.5 Delete application

`DELETE /api/vendors/api-access/applications/:applicationId`

Returns `data.message`. **This removes every key under the application and those keys stop working immediately.** Use a confirmation dialog that says so.

### 3.6 List keys

`GET /api/vendors/api-access/applications/:applicationId/keys` → `data.keys: ApiKey[]` (newest first).

### 3.7 Create key

`POST /api/vendors/api-access/applications/:applicationId/keys`

```json
{ "name": "production server", "expiresAt": "2027-06-30T00:00:00.000Z" }
```

`expiresAt` is optional (omit it for a key that never expires).

`scopes` is optional too. Send a subset of the application's scopes to make a more limited key, for example `["catalog:read", "orders:read"]` for a dashboard that must not be able to spend. When omitted, the key gets all of the application's scopes. Asking for a scope the application does not have returns `400 VALIDATION_ERROR` (Shape B).

`201`:

```json
{
  "success": true,
  "data": {
    "key": { "id": "66f2...", "prefix": "85g_ab12cd34", "status": "active", "...": "..." },
    "secret": "85g_ab12cd34XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    "message": "Copy this key now. For security it will not be shown again."
  }
}
```

**The `secret` is returned only in this response.** It is stored hashed and can never be shown again. The UI must:

1. Show it in a modal with a **Copy** button and a clear "you won't see this again" warning.
2. Not persist it (no localStorage, no Redux persist, no analytics events).
3. Require an explicit "I've saved it" confirmation before closing.
4. After closing, show only `prefix` (e.g. `85g_ab12cd34…`).

| Status | Code | Meaning / suggested UI |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` (Shape A) | Invalid body, or `expiresAt` not in the future |
| 400 | `VALIDATION_ERROR` (Shape B) | "An application can have at most 5 active keys. Revoke one first." |
| 403 | `FORBIDDEN` | The application is suspended — disable "Create key" and show a notice |
| 404 | `NOT_FOUND` | Application not found |

### 3.8 Revoke key

`DELETE /api/vendors/api-access/applications/:applicationId/keys/:keyId`

Returns `data.key` with `status: "revoked"`. Safe to call more than once. The key stops working on the next request. To **rotate**: create a new key, switch the integration over, then revoke the old one.

### 3.9 UI notes

- **Key status badges:** `active` (green), `expired` (grey), `revoked` (red). `expired` is computed from `expiresAt`.
- **Application status:** `suspended` means an admin has blocked it. Show a banner, hide "Create key", and show the existing keys as read-only.
- **Create-key button:** enable only when `application.status === 'active'` and `activeKeyCount < 5`.
- `rateLimitPerMinute` is display-only. Vendors cannot change it. `scopes` can be set when creating or updating an application and when creating a key (see 3.2, 3.4, 3.7).
- Show a **warning next to `orders:write`**: any key with it can spend the vendor's wallet balance. Suggest a separate, server-only key for it.
- `lastUsedAt` is refreshed at most every 5 minutes, so treat it as approximate ("last used ~5 min ago").
- A good place for a "Quick start" panel is next to the key list. See [section 7](#7-public-catalog-api-v1-reference) for the content.

---

## 3A. Vendor Dashboard — Browse the Public Catalog

Logged-in vendors can browse the shared product pool directly from the dashboard (no API key needed). It is the same data, filters, and response shape as the public `/v1/catalog` API, so one set of types serves both. Only **published** products are ever returned.

All routes require a **vendor** token. Validation failures are Shape A, and `404` is Shape B.

### 3A.1 List / search products

`GET /api/vendors/catalog`

| Param | Type | Description |
| :--- | :--- | :--- |
| `q` | string | Search. Case-insensitive match on name, tags, and description |
| `category` | string | Category `id` (from the categories endpoint below) |
| `tags` | string | Comma-separated, e.g. `gift,home`. Matches products with any of them |
| `minPrice`, `maxPrice` | number | Wholesale price range. A product matches if its base price **or any variant price** is in range. `minPrice` cannot exceed `maxPrice` |
| `availability` | `available` \| `unavailable` | |
| `sort` | `newest` \| `price_asc` \| `price_desc` \| `name` | Default `newest` |
| `page` | integer | Default 1 |
| `limit` | integer | 1–100, default 20 |

```http
GET /api/vendors/catalog?q=mug&category=66e0...&minPrice=1000&maxPrice=9000&sort=price_asc&page=1&limit=20
Authorization: Bearer <vendor_token>
```

Response `data`: `CatalogListResponse` — `{ products: CatalogProduct[], pagination }` (see [section 2](#2-typescript-types)).

```json
{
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
        "variants": [ { "sku": "TEE-M-BLK", "size": "M", "color": "Black", "images": [], "wholesalePrice": 5000 } ],
        "...": "..."
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
  }
}
```

Invalid filters (`limit=500`, `minPrice` above `maxPrice`, a malformed `category`, an unknown `sort`) return `400 VALIDATION_ERROR` with the field in `errors[]`.

### 3A.2 Category filter options

`GET /api/vendors/catalog/categories` → `data.categories: CatalogCategory[]` (`{ id, name, productCount }`), sorted by name. Only categories with at least one published product appear, so every option returns results. Use this for the filter dropdown instead of the general `/api/vendors/categories` endpoint.

### 3A.3 Get one product

`GET /api/vendors/catalog/:id` → `data.product: CatalogProduct`. `404 NOT_FOUND` if the product doesn't exist or is not published (for example it was archived while the vendor had the page open).

### 3A.4 UI notes

- **Price is wholesale.** Label it "Wholesale price" so vendors don't mistake it for a retail price. Vendors set their own selling price when they add a product to a storefront (see [section 3B](#3b-vendor-dashboard--sell-catalog-products-on-a-storefront)).
- Debounce the search box (about 300 ms) and reset `page` to 1 whenever any filter changes.
- Show `availability: "unavailable"` products with a badge instead of hiding them, or pass `availability=available` if you only want items that can be sold.
- A variant's `wholesalePrice` is already resolved. For products with variants of different prices, show "From ₦X" using the lowest variant price.
- `category` can be `null` for a product whose category was deleted.
- Product `id` is a slug, not a Mongo id. Keep it as a string and use it for the detail route.

---

## 3B. Vendor Dashboard — Sell Catalog Products on a Storefront

A vendor can add public catalog products to one of their storefronts and set their own selling price. Shoppers see them next to the vendor's own products.

> **Status:** vendors can list catalog products, shoppers can see and buy them, and the platform ships them. Checkout, orders, and vendor earnings are covered in [section 3C](#3c-checkout-orders-and-earnings-for-catalog-products).

All routes below require a **vendor** token and the storefront must belong to that vendor (otherwise `404 NOT_FOUND`). `:id` is the storefront's Mongo id. A catalog product is identified by its catalog `id` (the slug), shown below as `catalogProductId`.

Validation failures from the request body/params are Shape A (`VALIDATION_ERROR`, with `errors[]`). Business-rule failures (`404`, `409`, and a fully rejected add) are Shape B.

### Types

```typescript
type CatalogListingStatus =
  | 'live'             // shoppers can buy it
  | 'sold_out'         // visible, catalog marked it unavailable
  | 'needs_repricing'  // wholesale rose above the selling price; hidden from shoppers
  | 'hidden'           // the vendor switched it off
  | 'removed';         // unpublished or archived in the catalog; hidden from shoppers

interface VendorCatalogListing {
  catalogProductId: string;
  status: CatalogListingStatus;
  isVisible: boolean;
  sellingPrice: number;             // default retail price
  wholesalePrice: number | null;    // current wholesale price, null if the product is gone
  margin: number | null;            // LOWEST margin across the product or its variants; negative = needs repricing
  currency: 'NGN';
  product: {
    name: string;
    images: string[];
    category: { id: string; name: string } | null;
    availability: 'available' | 'unavailable';
  } | null;
  variants: Array<{
    key: string;                    // stable variant id within the product
    sku?: string; size?: string; color?: string;
    wholesalePrice: number;
    sellingPrice: number;
    margin: number;
  }>;                               // empty for products without variants
  createdAt: string;
  updatedAt: string;
}
```

### 3B.1 Browse the catalog for a storefront

`GET /api/vendors/storefronts/:id/catalog`

Same query params, filters, and response as [3A.1](#3a1-list--search-products), with one extra field on every product, so the UI can show an "Added" badge:

```typescript
type BrowseProduct = CatalogProduct & {
  listing:
    | { added: false }
    | { added: true; status: CatalogListingStatus; isVisible: boolean; sellingPrice: number; margin: number | null };
};
```

### 3B.2 Add products (one or many)

`POST /api/vendors/storefronts/:id/catalog-items` — up to 100 items per request.

```json
{
  "items": [
    { "catalogProductId": "cotton-tee-a1b2c3", "markupPercent": 40 },
    { "catalogProductId": "ceramic-mug-9f8e7d", "sellingPrice": 3500 },
    {
      "catalogProductId": "hoodie-4d5e6f",
      "sellingPrice": 12000,
      "variantPrices": [ { "sku": "HOOD-XL", "sellingPrice": 13500 } ]
    }
  ]
}
```

Per item, send **either** `sellingPrice` **or** `markupPercent` (not both). Optional: `variantPrices`, `isVisible` (default `true`).

- `sellingPrice` is the default price. Variants without an override use it.
- `markupPercent` prices the product **and every variant** from its own wholesale price (`wholesale × (1 + p/100)`, rounded up to the next whole naira). Use it for "apply +40% to these 30 products". Explicit `variantPrices` override it.
- `variantPrices[]` identify a variant by `sku` (preferred), or by `size` and/or `color` when it has no SKU.
- **A price can never be below wholesale**, per variant. The server enforces it.
- Adding a product that is already on the storefront **updates its pricing** instead of failing, so the call is safe to repeat.
- A storefront holds at most 1000 catalog products.

Items are accepted or rejected **individually**:

```json
{
  "success": true,
  "data": {
    "added": ["cotton-tee-a1b2c3"],
    "updated": ["ceramic-mug-9f8e7d"],
    "rejected": [
      { "catalogProductId": "hoodie-4d5e6f", "code": "PRICE_BELOW_WHOLESALE", "message": "Selling price cannot be below wholesale: HOOD-XL (… < wholesale …)" }
    ]
  }
}
```

Status is `201` when at least one product was newly added, otherwise `200`. If **nothing** could be saved the call fails with `400 VALIDATION_ERROR` (Shape B) and a message that lists the first reasons. Always read `rejected` on a success response and show it.

Rejection `code` values: `CATALOG_PRODUCT_NOT_FOUND` (not in the catalog or not published), `PRICE_BELOW_WHOLESALE`, `UNKNOWN_VARIANT`, `LISTING_LIMIT_REACHED`.

### 3B.3 List the storefront's catalog products

`GET /api/vendors/storefronts/:id/catalog-items?status=&page=&limit=`

| Param | Description |
| :--- | :--- |
| `status` | Optional `CatalogListingStatus` filter |
| `page`, `limit` | `limit` 1–100, default 20. Newest first |

Response `data`:

```typescript
{
  items: VendorCatalogListing[];
  summary: Record<CatalogListingStatus, number>;   // counts across ALL items, ignoring the status filter
  pagination: { page: number; limit: number; total: number; pages: number };  // total reflects the status filter
}
```

Use `summary` for filter tabs and a "3 products need repricing" banner. Status is computed live, so it changes when an admin edits the catalog.

### 3B.4 Change price or visibility

`PATCH /api/vendors/storefronts/:id/catalog-items/:catalogProductId` → `data.item: VendorCatalogListing`

Body, at least one field: `sellingPrice` **or** `markupPercent`, `variantPrices`, `isVisible`.

- Changing only `sellingPrice` keeps existing per-variant overrides. Sending `variantPrices` **replaces** them. `markupPercent` re-prices everything.
- Below-wholesale prices return `400 VALIDATION_ERROR` (Shape B).
- If the product was removed from the catalog, price changes return `409 CONFLICT`, but `isVisible` can still be changed.
- `404` if the product is not on the storefront.

### 3B.5 Remove

`DELETE /api/vendors/storefronts/:id/catalog-items/:catalogProductId` → `data: null`. `404` if it isn't on the storefront. Deleting a storefront also removes its catalog items.

### 3B.6 Public storefront changes

`GET /api/public/storefronts/:slug` and the storefront listing now include catalog items.

- Each product in `products[]` has a new `source: 'own' | 'catalog'` field. **Own products come first, then catalog products** in the order the vendor added them, in one paginated list.
- Catalog products have **no `stock`**. They carry `availability: 'available' | 'unavailable'` (also on each variant). Render "Sold out" for `unavailable`.
- Catalog variants have a `key` (stable variant id) plus `sku`/`size`/`color`, and `price` is the vendor's selling price. The wholesale price is never exposed.
- `PublicProductItem.id` for a catalog product is the catalog slug, not a Mongo id.
- Only `live` and `sold_out` items appear. `needs_repricing`, `hidden`, and `removed` items are not shown to shoppers.
- `stock` on **variants** is now optional in the type. It is still sent for own products.
- `productCount` includes the vendor's visible catalog items. On the storefront list it is a quick count that may include an item that has since been removed from the catalog.

```typescript
interface PublicProductItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  source: 'own' | 'catalog';
  price?: number;                       // products without variants
  stock?: number;                       // own products only
  availability?: 'available' | 'unavailable';  // catalog products only
  images?: string[];
  variants?: Array<{
    size?: string; color?: string; sku?: string;
    key?: string;                       // catalog variants only
    price: number;
    stock?: number;                     // own variants only
    availability?: 'available' | 'unavailable';  // catalog variants only
    images: string[];
  }>;
}
```

### 3B.7 UI notes

- **Margin calculator:** when the vendor types a price, show `price − wholesale` live, per variant. Disable save when negative (the server also rejects it).
- **Bulk add:** multi-select in the catalog browser, then one `POST` with a shared `markupPercent`. Show the `rejected` list afterward.
- **Repricing banner:** use `summary.needs_repricing`. Those products are invisible to shoppers until fixed.
- **Don't show wholesale to shoppers.** It only appears in the vendor endpoints above.

---

## 3C. Checkout, Orders, and Earnings for Catalog Products

### How it works

A vendor's storefront can now sell two kinds of products. The shopper checks out once and pays once, but the cart is split by who ships it:

| Cart contains | Orders created | Shipped by |
| :--- | :--- | :--- |
| Only vendor's own products | 1 order, `fulfilledBy: "vendor"` | The vendor (admin dispatches from the vendor's address, as before) |
| Only catalog products | 1 order, `fulfilledBy: "platform"` | The platform, from its own address (admin dispatches) |
| Both | **2 orders**, one of each, sharing a `checkoutReference` | Each from its own place |

### Shopper checkout

`POST /api/public/storefronts/:slug/orders`. Full contract in `PUBLIC_STOREFRONT_API.md`. The only change to the request is the item shape:

```json
{
  "customer": { "name": "Ada", "email": "ada@example.com" },
  "deliveryAddress": { "line1": "1 Road", "state": "Lagos" },
  "items": [
    { "productId": "671641bb9f1b2c0012343333", "quantity": 1 },
    { "source": "catalog", "productId": "cotton-tee-a1b2c3", "variantKey": "sku:tee-xl", "quantity": 2 }
  ]
}
```

- Send each product's `source` from the public storefront response. A missing `source` means `own`, so existing carts keep working.
- For a catalog product, `productId` is its catalog `id` (slug). If it has variants, send the variant's `key` as `variantKey`.
- The server prices everything itself. If the vendor changed a price, or the product sold out, was hidden, or was removed since the shopper loaded the page, the **whole cart is rejected** with a `400` message naming the product. Re-fetch the storefront and let the shopper adjust.
- The response has one `paymentUrl`, a `checkoutReference`, and an `orders[]` array with each order's `fulfilledBy`. Show every entry on the confirmation screen.

### What each side sees

| Who | What |
| :--- | :--- |
| Shopper | `GET /api/public/orders/:reference` returns that order plus `relatedOrders[]` for the rest of the checkout. Wholesale prices are never included. |
| Vendor | `GET /api/vendors/orders` includes platform orders. Filter with `?fulfilledBy=platform` or `vendor`. Each order has `fulfilledBy`, and platform orders have `catalogEconomics: { wholesaleTotal, vendorMargin }`. |
| Admin | See `ADMIN_ORDER_LOGISTICS_FRONTEND_GUIDE.md` section 5.5. |

Vendors **cannot change the status** of a platform-fulfilled order. `PATCH /api/vendors/orders/:id/fulfillment` returns `403` for them, so hide the status control when `fulfilledBy === "platform"` and show "Fulfilled by 85gifts" instead.

### Earnings

| Order | Vendor is credited | When | Platform fee |
| :--- | :--- | :--- | :--- |
| Vendor-fulfilled | Order total minus the `product_sale` fee (unchanged) | At payment | Yes, as before |
| Platform-fulfilled | Selling price minus wholesale, summed over the lines (`catalogEconomics.vendorMargin`) | **When the order is delivered** | None. The wholesale amount is the platform's share |

Worked example: a shopper buys 2 tees at ₦8,000 (wholesale ₦5,000) and one of the vendor's own hoodies at ₦10,000, and pays ₦26,000 in total.

- Hoodie order (₦10,000): the vendor is credited at payment, minus the usual fee.
- Tee order (₦16,000): the platform keeps ₦10,000. When it is delivered, the vendor is credited ₦6,000.

On a platform order, `earningsCredited` is `false` until delivery, then `true` and `earnings.netCredited` holds the margin. Tell vendors the margin is paid on delivery, and show it as "Pending" until then. Cancelled platform orders never pay out.

### Things to know

- **Free orders** cannot include catalog products.
- **Cancelling does not refund the shopper.** There is no refund flow yet, so refunds are manual in Paystack for now.
- **Delivery fee** is still not charged to shoppers.
- Orders from before this release have no `fulfilledBy`. Treat a missing value as `"vendor"`.

---

## 4. Admin Dashboard — Catalog Curation

All routes require an **admin** token (`superAdmin`, `admin`, or `subAdmin`). Product `:slug` is the product's public `id`.

Categories come from the existing endpoint. Use product categories only:

```http
GET /api/admin/categories?type=product
```

Pass a category's `_id` as `categoryId`. Admins create new categories there as well. (Note this older endpoint's payload is `data.data: Category[]` and uses `_id`.)

### 4.1 List products

`GET /api/admin/catalog?page=1&limit=20&status=draft&search=mug`

Query: see `AdminCatalogListQuery`. Returns drafts, published, and archived (newest first):

```json
{
  "success": true,
  "data": {
    "products": [ { "id": "ceramic-mug-a1b2c3", "status": "draft", "...": "..." } ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
  }
}
```

### 4.2 Get one product

`GET /api/admin/catalog/:slug` → `data.product: AdminCatalogProduct`. `404 NOT_FOUND` if missing.

### 4.3 Create product

`POST /api/admin/catalog`

```json
{
  "name": "Cotton Tee",
  "description": "Soft cotton tee",
  "categoryId": "66e0...",
  "images": ["https://cdn.example.com/tee.jpg"],
  "tags": ["apparel"],
  "wholesalePrice": 5000,
  "availability": "available",
  "status": "draft",
  "variants": [
    { "size": "M", "color": "Black", "sku": "TEE-M-BLK", "images": [], "wholesalePrice": 5000 },
    { "size": "XL", "color": "Black", "sku": "TEE-XL-BLK", "wholesalePrice": 5500 }
  ]
}
```

`201` → `data.product`. Variants may carry their own `wholesalePrice`. A variant without one uses the product-level price, and the API always returns the resolved price per variant.

| Status | Code | Meaning |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` (Shape A) | Field errors (e.g. duplicate SKU inside the same product, variant with no sku/size/color, price ≤ 0) |
| 400 | `VALIDATION_ERROR` (Shape B) | "Category not found. Choose an existing product category." |
| 409 | `CONFLICT` | "SKU already in use: TEE-M-BLK" — SKUs are unique across the whole catalog |

Images are **URLs only** for now (there is no upload endpoint for catalog images). Host them first (for example on Cloudinary) and pass the URLs.

### 4.4 Update product

`PUT /api/admin/catalog/:slug` — send any subset of the create fields except `status` (at least one). `variants`, `images`, and `tags` **replace** the whole list when sent. The product `id` (slug) does not change. Returns `data.product`.

### 4.5 Change status (publish / unpublish / archive)

`PATCH /api/admin/catalog/:slug/status`

```json
{ "status": "published" }
```

| Status | Meaning |
| :--- | :--- |
| `draft` | Hidden from the public API. Use for new or unpublished products. |
| `published` | Visible to API consumers. |
| `archived` | Removed from the public API. There is no hard delete. |

Returns `data.product`. Publishing fails with `400` if the product's category no longer exists. When a product that was published earlier moves to `draft` or `archived`, integrators are told it was removed through the changes feed.

**Suggested UI:** a list with status tabs (Draft / Published / Archived), a publish toggle on each row, and archive instead of delete. Use `availability` for "temporarily out of stock" instead of unpublishing.

### 4.6 Bulk import (CSV)

Two calls: download the template, then upload a filled file. Always **dry-run first**.

**Template:** `GET /api/admin/catalog/bulk/template` returns a CSV file download (`catalog-upload-template.csv`). Use the `Authorization` header, so fetch it as a blob rather than a plain link.

**Upload:** `POST /api/admin/catalog/bulk?dryRun=true`

- `multipart/form-data`, a single `.csv` file in the field named **`file`**
- Max 2 MB and 500 data rows
- `?dryRun=true` validates only and creates nothing. Omit it to import.

CSV columns (required: `name`, `category`, `wholesale_price`):

| Column | Notes |
| :--- | :--- |
| `name` | Rows with the same name become variants of one product |
| `category` | Name of an **existing product category** (case-insensitive) |
| `description` | Optional |
| `wholesale_price` | Product-level default price. Must match on every row of the same product |
| `tags` | Separate with `\|`, e.g. `gift\|home` |
| `image_urls` | Separate with `\|` |
| `availability` | `available` (default) or `unavailable` |
| `status` | `draft` (default) or `published` |
| `variant_size`, `variant_color`, `variant_sku` | Fill at least one on **every** row of a variant product |
| `variant_price` | Optional per-variant wholesale price override |
| `variant_image_urls` | Separate with `\|` |

Rules: a simple product is one row. A product with variants uses one row per variant, and every row must have variant details. A product whose name already exists in the catalog, or whose SKU is already in use, is rejected as a whole (all of its rows); the other products in the file are still imported.

**Result shape** (`CatalogBulkResult`):

- Some or all rows OK → `200` (dry run) or `201` (something created), with `{ success: true, data: CatalogBulkResult }`. Show `errors[]` for any skipped products.
- **Nothing** importable → `400`, **Shape A with an unusual payload**: `{ success: false, message: "No products are ready to import" | "No products were imported", code: "BULK_IMPORT_FAILED", errors: CatalogBulkResult }`. The row errors are at `response.errors.errors[]`.
- File-level problems → `400` Shape A with `code`: `FILE_REQUIRED`, `INVALID_CSV` (missing/unknown/duplicate columns, empty file, unterminated quote), or `TOO_MANY_ROWS`. Wrong file type or oversize files return Shape B with `INVALID_FILE_TYPE` or `FILE_TOO_LARGE`.

**Suggested flow:** pick file → upload with `dryRun=true` → show "N ready, M with errors" and the error table (row numbers, product name, message) → if N > 0, "Import N products" re-uploads the same file without `dryRun`.

```typescript
async function uploadCatalogCsv(file: File, dryRun: boolean, token: string) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`/api/admin/catalog/bulk${dryRun ? '?dryRun=true' : ''}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }, // do not set Content-Type; the browser adds the boundary
    body: form,
  });
  return res.json();
}
```

---

## 5. Admin Dashboard — API Oversight

### 5.1 List applications

`GET /api/admin/api-access/applications?page=1&limit=20&vendorId=<id>&status=suspended`

All query params are optional. Returns:

```json
{
  "success": true,
  "data": {
    "applications": [ { "id": "66f1...", "vendorId": "65aa...", "status": "active", "...": "..." } ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
  }
}
```

### 5.2 Suspend / reactivate

`PATCH /api/admin/api-access/applications/:applicationId/status`

```json
{ "status": "suspended" }
```

Returns `data.application`. Suspending blocks **every key** under the application immediately without deleting them. The vendor sees `status: "suspended"` and cannot create new keys. Set `"active"` to restore.

---

## 6. Screen Map (suggested)

**Vendor dashboard — "API Access"**

1. *Applications list* — name, status, active keys, "New application".
2. *Application detail* — keys table (name, prefix, status, last used, expires, revoke), "Create key", edit/delete application, quick start panel.
3. *Create-key modal → secret reveal modal* (copy, one-time warning).

**Vendor dashboard — "Product Catalog"** (browse the shared pool; see [section 3A](#3a-vendor-dashboard--browse-the-public-catalog))

1. *Catalog list* — search box, filters (category, price range, availability, tags), sort, pagination.
2. *Product detail* — images, variants with wholesale prices.

**Admin dashboard — "Catalog"**

1. *Products list* — status tabs, search, category filter, publish toggle.
2. *Product editor* — fields, images (URLs), variants table with optional per-variant price.
3. *Bulk import* — template download, upload, dry-run report, import.

**Admin dashboard — "API Applications"**

1. *Applications list* — filter by vendor/status, suspend/reactivate.

---

## 7. Public Catalog API (`/v1`) Reference

This section is for the vendor-facing developer docs (a "Quick start" panel or docs page). It documents what the vendor's own server calls.

### Authentication

Send the key on every request, either way:

```http
Authorization: Bearer 85g_your_key_here
```

```http
X-API-Key: 85g_your_key_here
```

A dashboard login token is **not** an API key and is rejected.

### Endpoints

The catalog endpoints below are all `GET` and need the `catalog:read` scope (every application has it). Ordering has its own scopes and is documented in [section 7A](#7a-orders-api-v1-reference).

#### List products

`GET /v1/catalog/products`

| Param | Type | Description |
| :--- | :--- | :--- |
| `q` | string | Case-insensitive match on name, tags, description |
| `category` | string | Category `id` (from the categories endpoint) |
| `tags` | string | Comma-separated; matches products with any of them |
| `minPrice`, `maxPrice` | number | Matches a product if its base price **or any variant price** is in range |
| `availability` | `available` \| `unavailable` | |
| `sort` | `newest` \| `price_asc` \| `price_desc` \| `name` | Default `newest` |
| `page` | integer | Default 1 |
| `limit` | integer | 1–100, default 20 |

Response `data`: `CatalogListResponse` — `{ products, pagination }`.

#### Get one product

`GET /v1/catalog/products/:id` → `data.product` (`CatalogProduct`). `404 NOT_FOUND` for unknown or unpublished products.

#### List categories

`GET /v1/catalog/categories` → `data.categories: CatalogCategory[]`. Only categories that contain at least one published product.

#### Changes feed (keep a local copy in sync)

`GET /v1/catalog/changes?since=<ISO date>&cursor=<cursor>&limit=100`

| Param | Description |
| :--- | :--- |
| `since` | Optional. Only changes at or after this time. Ignored when `cursor` is given |
| `cursor` | Optional. Use the `nextCursor` from the previous response |
| `limit` | 1–200, default 100 |

Response `data`: `{ items, nextCursor, hasMore }`. Each item is a full `CatalogProduct` **or** `{ id, deleted: true, updatedAt }` for a product that was published and has since been unpublished or archived (delete it from your copy).

Sync loop:

```typescript
let cursor: string | null = loadSavedCursor(); // null on first run = full sync
let hasMore = true;
while (hasMore) {
  const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  const { data } = await callApi(`/v1/catalog/changes${qs}`);
  for (const item of data.items) {
    'deleted' in item ? removeLocal(item.id) : upsertLocal(item);
  }
  if (data.nextCursor) { cursor = data.nextCursor; saveCursor(cursor); }
  hasMore = data.hasMore;
}
// later runs: start from the saved cursor to pick up only new changes
```

### Example request

```bash
curl "https://<api-host>/v1/catalog/products?category=66e0...&sort=price_asc&limit=20" \
  -H "Authorization: Bearer 85g_your_key_here"
```

```javascript
// Node 18+ — run on the server, never in a browser
const res = await fetch('https://<api-host>/v1/catalog/products?limit=20', {
  headers: { Authorization: `Bearer ${process.env.CATALOG_API_KEY}` },
});
const { data } = await res.json();
```

### Example response

```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "cotton-tee-a1b2c3",
        "name": "Cotton Tee",
        "description": "Soft cotton tee",
        "category": { "id": "66e0...", "name": "Apparel" },
        "images": ["https://cdn.example.com/tee.jpg"],
        "tags": ["apparel"],
        "wholesalePrice": 5000,
        "currency": "NGN",
        "availability": "available",
        "variants": [
          { "sku": "TEE-M-BLK", "size": "M", "color": "Black", "images": [], "wholesalePrice": 5000 },
          { "sku": "TEE-XL-BLK", "size": "XL", "color": "Black", "images": [], "wholesalePrice": 5500 }
        ],
        "createdAt": "2026-12-08T10:00:00.000Z",
        "updatedAt": "2026-12-08T10:00:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
  }
}
```

### Errors (all Shape B)

| Status | Code | Meaning |
| :--- | :--- | :--- |
| 401 | `API_KEY_REQUIRED` | No key sent |
| 401 | `INVALID_API_KEY` | Malformed or unknown key (including dashboard tokens) |
| 401 | `API_KEY_REVOKED` | The key was revoked |
| 401 | `API_KEY_EXPIRED` | The key passed its expiry |
| 403 | `API_APPLICATION_SUSPENDED` | An admin suspended the application |
| 403 | `INSUFFICIENT_SCOPE` | The key lacks the scope for this route |
| 400 | `VALIDATION_ERROR` | Bad query. The message names the field, e.g. `Validation failed - limit: Number must be less than or equal to 100` |
| 404 | `NOT_FOUND` | Unknown product or route |
| 429 | `RATE_LIMIT_EXCEEDED` | Over the application's per-minute limit |

### Rate limits and caching

- Each key is limited **per minute** to its application's `rateLimitPerMinute` (60 by default). Responses include `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` headers.
- Responses are cacheable for 30 seconds and carry an `ETag`. Send `If-None-Match` to get a cheap `304 Not Modified` when nothing changed.
- For large local copies, prefer the **changes feed** over re-listing the whole catalog.

---

## 7A. Orders API (`/v1`) Reference

This section is for the vendor-facing developer docs. It documents how a vendor's server buys catalog products at **wholesale** and has the platform ship them to the vendor's customer.

### How it works

1. The vendor sells to their own customer however they like (their own shop, Shopify, and so on) and collects the retail price themselves.
2. Their server calls `POST /v1/orders` with the products, quantities, and the customer's delivery details.
3. The **wholesale total is debited from the vendor's funded wallet balance immediately.** There is no payment link. If the balance is too low the order is rejected.
4. The platform dispatches and delivers the parcel. The server follows progress with `GET /v1/orders/:id`.

Things to be clear about in the UI and docs:

- Prices are the live wholesale prices from the catalog. Anything the caller sends about price is ignored.
- Only the vendor's **funded balance** pays for orders: money added with "Fund wallet". Sales earnings are not spendable here. Money reserved for pending withdrawals is excluded.
- The vendor earns nothing from the platform on these orders (their margin is what they charged their own customer). Delivering an API order pays no margin.
- There is no delivery fee yet.

### Scopes

| Endpoint | Scope |
| :--- | :--- |
| `POST /v1/orders/quote`, `GET /v1/orders`, `GET /v1/orders/:id`, `GET /v1/wallet` | `orders:read` |
| `POST /v1/orders`, `POST /v1/orders/:id/cancel` | `orders:write` |

Neither is granted by default. See 3.2 and 3.7 for how a vendor enables them. A missing scope returns `403 INSUFFICIENT_SCOPE`.

### Types

```typescript
export interface ApiOrderItem {
  productId: string;        // catalog product id (slug)
  name: string;
  variantKey?: string;
  variantSku?: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;        // wholesale, NGN
  totalPrice: number;
  image?: string;
}

export interface ApiOrder {
  id: string;               // platform order id, e.g. "ORD-MXNGXC28-VHVGQI"
  reference: string;        // the integrator's own reference
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed' | 'cancelled';
  currency: 'NGN';
  items: ApiOrderItem[];
  subtotal: number;
  totalAmount: number;      // debited from the wallet
  recipient: { name: string; email: string; phone?: string };
  deliveryAddress: { line1?: string; line2?: string; city?: string; state?: string; country?: string; postalCode?: string } | null;
  cancellable: boolean;     // true until the platform dispatches it
  shipment: { carrier: string; trackingNumber: string; status: string | null } | null;
  paidAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
```

`status` meanings: `pending` (paid, waiting for the platform to dispatch), `processing` (dispatched), `shipped` (in transit), `delivered`, `cancelled`. `shipment` appears once the order is dispatched. Its `status` is the carrier status as of the platform's last check, so it can lag behind `status`.

### Place an order

`POST /v1/orders` (scope `orders:write`)

```json
{
  "reference": "SHOP-1042",
  "recipient": { "name": "Ada Okonkwo", "email": "ada@example.com", "phone": "08012345678" },
  "deliveryAddress": { "line1": "10 Example Street", "city": "Ikeja", "state": "Lagos" },
  "items": [
    { "productId": "cotton-tee-a1b2c3", "variantSku": "TEE-XL-BLK", "quantity": 2 },
    { "productId": "ceramic-mug-d4e5f6", "quantity": 1 }
  ]
}
```

| Field | Rules |
| :--- | :--- |
| `reference` | Required. Your own id for this order, 1 to 100 characters (letters, numbers, `. _ : / -`). **Unique per application** and the key to safe retries (below) |
| `recipient` | `name`, `email`, and `phone` are all required. This is your customer, not the vendor |
| `deliveryAddress` | `line1` and `state` required. `state` should be a Nigerian state name (the platform dispatches with a courier that needs it). `line2`, `city`, `country`, `postalCode` optional |
| `items` | 1 to 30 lines, each `productId` (catalog id), `quantity` (1 to 50), and for products with variants either `variantKey` or `variantSku` |

`201` when the order is created, `200` when the reference had already been used (see retries):

```json
{
  "success": true,
  "data": {
    "order": { "id": "ORD-MXNGXC28-VHVGQI", "reference": "SHOP-1042", "status": "pending", "paymentStatus": "paid", "totalAmount": 12000, "cancellable": true, "...": "..." },
    "replayed": false
  }
}
```

**Retries are safe.** If a request times out, send it again with the **same `reference` and body**. The wallet is debited at most once per reference, and you get the original order back with `replayed: true`. If the same reference is sent with a different body, you get `409 REFERENCE_CONFLICT`, so use a new reference for a different order. If the first request is still being processed you may get `409 ORDER_IN_PROGRESS`: wait a few seconds and retry.

### Quote (a dry run)

`POST /v1/orders/quote` (scope `orders:read`). Same body, `reference` optional. Places nothing and charges nothing.

```json
{
  "success": true,
  "data": {
    "quote": {
      "currency": "NGN",
      "items": [ { "productId": "cotton-tee-a1b2c3", "unitPrice": 5500, "quantity": 2, "totalPrice": 11000, "...": "..." } ],
      "total": 12000,
      "wallet": { "availableBalance": 8000, "canAfford": false, "shortfall": 4000 }
    }
  }
}
```

Use it to show the vendor the cost and ask them to top up before placing the order. Prices can change between a quote and an order.

### Other endpoints

| Endpoint | Returns |
| :--- | :--- |
| `GET /v1/orders/:id` | `data.order`. `:id` is the platform id (`ORD-...`). `404 NOT_FOUND` if it is not this vendor's API order |
| `GET /v1/orders?status=&reference=&page=&limit=` | `data.orders` and `data.pagination`, newest first. `limit` 1 to 100, default 20. Use `reference` to look an order up by your own id |
| `POST /v1/orders/:id/cancel` | `data.order` with `status: "cancelled"` and `paymentStatus: "refunded"`. The wallet is credited back. Only possible while `cancellable` is true, otherwise `409 ORDER_NOT_CANCELLABLE`. Repeating it is harmless |
| `GET /v1/wallet` | `data.wallet`: `{ currency, balance, pendingWithdrawals, availableBalance }`. `availableBalance` is what orders can spend |

Orders are never cached (`Cache-Control: no-store`). There are no webhooks yet, so poll `GET /v1/orders/:id` (every few minutes is plenty) or list with `status`.

### Order errors (all Shape B)

| Status | Code | Meaning |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Bad body. The message names the fields |
| 402 | `INSUFFICIENT_BALANCE` | The wallet cannot cover the total. The message includes the available amount |
| 403 | `INSUFFICIENT_SCOPE` | The key lacks `orders:read` or `orders:write` |
| 403 | `WALLET_INACTIVE` | The vendor's wallet is disabled |
| 404 | `NOT_FOUND` | Unknown order |
| 409 | `REFERENCE_CONFLICT` | `reference` already used with a different body |
| 409 | `ORDER_IN_PROGRESS` | The same reference is still being processed. Retry shortly |
| 409 | `ORDER_NOT_CANCELLABLE` | Already dispatched (or cancelled by the platform) |
| 409 | `CURRENCY_MISMATCH` | The vendor's wallet is not in NGN |
| 422 | `PRODUCT_NOT_FOUND` | A `productId` does not exist |
| 422 | `PRODUCT_UNAVAILABLE` | Unpublished, removed, or marked unavailable |
| 422 | `VARIANT_REQUIRED` | The product has variants and none was given |
| 422 | `VARIANT_NOT_FOUND` | Unknown variant, or a variant given for a product with none |
| 422 | `INVALID_ORDER_TOTAL` | The order has no payable amount |

### Seeing API orders in the dashboard

API orders appear in `GET /api/vendors/orders` with `channel: "api"`, `fulfilledBy: "platform"`, `paymentMethod: "wallet"`, and no storefront fields (`storefrontId`, `storefrontSlug`, and `storefrontName` are absent). They are read-only for the vendor like other platform orders. The wallet transaction list shows two new categories: `catalog_order` (debit) and `catalog_order_refund` (credit). Add them to the category labels and filters.

---

## 8. Quick Reference

| Action | Method & path | Auth |
| :--- | :--- | :--- |
| List applications | `GET /api/vendors/api-access/applications` | Vendor |
| Create application | `POST /api/vendors/api-access/applications` | Vendor |
| Get application + keys | `GET /api/vendors/api-access/applications/:applicationId` | Vendor |
| Update application | `PATCH /api/vendors/api-access/applications/:applicationId` | Vendor |
| Delete application | `DELETE /api/vendors/api-access/applications/:applicationId` | Vendor |
| List keys | `GET /api/vendors/api-access/applications/:applicationId/keys` | Vendor |
| Create key (secret shown once) | `POST /api/vendors/api-access/applications/:applicationId/keys` | Vendor |
| Revoke key | `DELETE /api/vendors/api-access/applications/:applicationId/keys/:keyId` | Vendor |
| Browse public catalog (search & filters) | `GET /api/vendors/catalog` | Vendor |
| Catalog category filter options | `GET /api/vendors/catalog/categories` | Vendor |
| Get one public catalog product | `GET /api/vendors/catalog/:id` | Vendor |
| Browse catalog with "added" state | `GET /api/vendors/storefronts/:id/catalog` | Vendor |
| Add catalog products to a storefront | `POST /api/vendors/storefronts/:id/catalog-items` | Vendor |
| List a storefront's catalog products | `GET /api/vendors/storefronts/:id/catalog-items` | Vendor |
| Reprice / hide a catalog product | `PATCH /api/vendors/storefronts/:id/catalog-items/:catalogProductId` | Vendor |
| Remove a catalog product from a storefront | `DELETE /api/vendors/storefronts/:id/catalog-items/:catalogProductId` | Vendor |
| Checkout (own and/or catalog items) | `POST /api/public/storefronts/:slug/orders` | None |
| Order status (with `relatedOrders`) | `GET /api/public/orders/:reference` | None |
| Filter vendor orders by who ships | `GET /api/vendors/orders?fulfilledBy=platform` | Vendor |
| Update a platform order's status | `PATCH /api/admin/orders/:id/fulfillment` | Admin |
| List catalog products | `GET /api/admin/catalog` | Admin |
| Get catalog product | `GET /api/admin/catalog/:slug` | Admin |
| Create catalog product | `POST /api/admin/catalog` | Admin |
| Update catalog product | `PUT /api/admin/catalog/:slug` | Admin |
| Publish / unpublish / archive | `PATCH /api/admin/catalog/:slug/status` | Admin |
| Download CSV template | `GET /api/admin/catalog/bulk/template` | Admin |
| Bulk import (`?dryRun=true`) | `POST /api/admin/catalog/bulk` | Admin |
| List API applications | `GET /api/admin/api-access/applications` | Admin |
| Suspend / reactivate application | `PATCH /api/admin/api-access/applications/:applicationId/status` | Admin |
| List products (public API) | `GET /v1/catalog/products` | API key |
| Get product (public API) | `GET /v1/catalog/products/:id` | API key |
| List categories (public API) | `GET /v1/catalog/categories` | API key |
| Changes feed (public API) | `GET /v1/catalog/changes` | API key |
| Quote an order (public API) | `POST /v1/orders/quote` | API key (`orders:read`) |
| Place an order, paid from wallet (public API) | `POST /v1/orders` | API key (`orders:write`) |
| List orders (public API) | `GET /v1/orders` | API key (`orders:read`) |
| Get an order (public API) | `GET /v1/orders/:id` | API key (`orders:read`) |
| Cancel and refund an order (public API) | `POST /v1/orders/:id/cancel` | API key (`orders:write`) |
| Wallet balance (public API) | `GET /v1/wallet` | API key (`orders:read`) |

---

## 9. Error Handling Helper

```typescript
export interface NormalizedError {
  message: string;
  code?: string;
  fieldErrors: { field: string; message: string }[];
}

/** Handles both error shapes, plus the bulk-import failure payload. */
export function normalizeError(body: any): NormalizedError {
  // Shape B: { success: false, error: { message, code } }
  if (body?.error && typeof body.error === 'object') {
    return { message: body.error.message ?? 'Request failed', code: body.error.code, fieldErrors: [] };
  }

  // Shape A: { success: false, message, code, errors? }
  const fieldErrors = Array.isArray(body?.errors) ? body.errors : [];
  return {
    message: body?.message ?? 'Request failed',
    code: body?.code,
    fieldErrors,
  };
}

/** Bulk import failure: row errors live at body.errors.errors */
export function bulkRowErrors(body: any): CatalogBulkError[] {
  return body?.code === 'BULK_IMPORT_FAILED' ? (body.errors?.errors ?? []) : [];
}
```

---

## 10. Things to Know

- **Secrets:** a key's full value exists only in the create-key response. If a vendor loses it, they create a new key and revoke the old one.
- **Limits:** 10 applications per vendor, 5 active keys per application.
- **Email verification:** vendors must verify their email before creating an application.
- **Scopes:** `catalog:read`, `orders:read`, and `orders:write` exist today. More offerings will arrive as new scopes, so treat `scopes` as a list, not a fixed value.
- **`orders:write` spends money.** Keys with it can debit the vendor's wallet without any human confirmation, and there is no spend limit yet. Warn vendors to keep such keys on a server and to revoke any that leak.
- **Catalog images are URLs only.** There is no catalog image upload endpoint yet.
- **Deleting a category** does not remove it from catalog products. Their `category` becomes `null` in responses, so handle that in pickers and lists.
- **Search** (`q`) is a simple text match, not ranked full-text search.
