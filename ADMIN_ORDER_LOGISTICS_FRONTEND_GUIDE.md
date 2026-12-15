# Admin Order & Logistics — Frontend Integration Guide

This guide documents how the **admin dashboard** should integrate **storefront orders** with **subsidized logistics** (Fez Delivery). Logistics is **not** created automatically at checkout or payment. An admin reviews each paid order, completes/corrects pickup and delivery details, then **dispatches** logistics manually.

---

## 1. Overview & business rules

| Topic | Behavior |
|--------|----------|
| Who pays the customer | **No shipping fee** — `order.totalAmount` = product `subtotal` only (Paystack unchanged). |
| Who pays Fez | **Platform** (your Fez corporate wallet is debited when dispatch succeeds). |
| When Fez is called | Only on **`POST /api/admin/orders/:id/logistics/dispatch`** after admin submits the form. |
| Pickup | Vendor business (prefilled from vendor profile). |
| Delivery | Customer + order `deliveryAddress` (prefilled; admin may fix missing fields). |
| Provider | **`fez`** today; architecture supports more providers later. |
| Data model | **`Shipment`** collection (standalone rows + retry attempts). Order keeps **`activeShipmentId`** when dispatch succeeds. |

### Workflow (admin)

```text
Customer pays on storefront (unchanged)
  │
  ▼
Order paymentStatus = "paid"
  │
  ▼
Admin: GET /api/admin/orders?needsLogistics=true
  │
  ▼
Admin opens order: GET /api/admin/orders/:id
  ├─ logisticsPrefill (editable form defaults)
  ├─ latestShipment (if any previous attempt)
  └─ canDispatch flag
  │
  ▼
Admin loads states: GET /api/public/logistics/states
  │
  ▼
Admin edits form and submits
  POST /api/admin/orders/:id/logistics/dispatch
  │
  ├─ Success: shipment.status = "created", shipment.externalId = Fez orderNo
  │            order.activeShipmentId set, fulfillmentStatus may → "processing"
  │
  └─ Failure: shipment.status = "failed", shipment.lastError set (order stays paid; retry allowed)
```

### When is `needsLogistics` / `canDispatch` true?

Both are `true` when **all** of the following hold:

- `order.paymentStatus === "paid"`
- There is **no** shipment for this order with `status === "created"` **and** a non-empty `externalId` (Fez order number)

If the last attempt **failed**, `canDispatch` is still `true` (new attempt with higher `attemptNumber`).

---

## 2. Authentication

All **admin order** routes require:

```http
Authorization: Bearer <admin_access_token>
```

Obtain the token via existing admin login (`POST /api/admin/login`). Roles: `superAdmin`, `admin`, `subAdmin`.

**Public logistics** (`/api/public/logistics/*`) requires **no** auth (safe for state dropdowns in admin UI).

---

## 3. Response envelope

Success:

```json
{
  "success": true,
  "data": { ... }
}
```

Error (typical):

```json
{
  "success": false,
  "message": "Human-readable message",
  "code": "VALIDATION_ERROR",
  "errors": [ { "field": "...", "message": "..." } ]
}
```

Admin order list/detail responses are **not** double-nested; read fields from `response.data`.

---

## 4. TypeScript types (frontend)

```typescript
export type OrderPaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export type OrderFulfillmentStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type ShipmentRecordStatus =
  | 'draft'
  | 'submitted'
  | 'created'
  | 'failed'
  | 'cancelled';

export type LogisticsProviderId = 'fez';

export interface ShipmentContactSnapshot {
  state: string;       // Fez state name, e.g. "Lagos", "FCT"
  address: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  inventoryId?: string;
  name: string;
  variantSku?: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image?: string;
}

export interface Order {
  _id: string;
  orderReference: string;
  storefrontId: string;
  storefrontSlug: string;
  storefrontName: string;
  vendorId: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  deliveryAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  items: OrderItemSnapshot[];
  subtotal: number;
  totalAmount: number;
  paymentStatus: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
  activeShipmentId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LatestShipmentSummary {
  _id: string;
  status: ShipmentRecordStatus;
  externalId?: string;   // Fez orderNo — show as "Tracking / Fez ID"
  attemptNumber: number;
  lastError?: string;
  dispatchedAt?: string;
}

export interface AdminOrderListItem extends Order {
  needsLogistics: boolean;
  canDispatch: boolean;
  latestShipment?: LatestShipmentSummary;
}

export interface LogisticsPrefill {
  provider?: LogisticsProviderId;
  pickup: ShipmentContactSnapshot;
  dropoff: ShipmentContactSnapshot;
  weightKg: number;
  declaredValue: number;
  itemDescription: string;
  additionalDetails?: string;
  fragile?: boolean;
}

export interface DispatchLogisticsBody {
  provider?: 'fez';
  pickup: ShipmentContactSnapshot;
  dropoff: ShipmentContactSnapshot;
  weightKg: number;
  declaredValue: number;
  itemDescription: string;
  additionalDetails?: string;
  fragile?: boolean;
}

export interface Shipment extends LogisticsPrefill {
  _id: string;
  orderId: string;
  orderReference: string;
  vendorId: string;
  provider: LogisticsProviderId;
  status: ShipmentRecordStatus;
  externalId?: string;
  uniqueId: string;
  attemptNumber: number;
  subsidized: boolean;
  dispatchedBy?: string;
  dispatchedAt?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export type CanonicalShipmentStatus =
  | 'quoted'
  | 'created'
  | 'pickup_pending'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed'
  | 'returned';

export interface LogisticsTrackHistoryEntry {
  status: string;
  at: string;
  description?: string;
}

export interface LogisticsTrack {
  shipmentId: string;
  orderReference: string;
  provider: LogisticsProviderId;
  externalId: string;
  status: CanonicalShipmentStatus;
  providerStatus: string;
  history: LogisticsTrackHistoryEntry[];
  order?: {
    orderNo?: string;
    recipientName?: string;
    recipientAddress?: string;
    recipientState?: string;
    senderName?: string;
    senderAddress?: string;
    createdAt?: string;
    timezone?: string;
    proofOfDelivery?: string | null;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}
```

---

## 5. Admin API endpoints

Base path: **`/api/admin/orders`** (mounted under existing `/api/admin` with `authenticateAdmin`).

### 5.1 List orders

```http
GET /api/admin/orders
```

**Query parameters**

| Param | Type | Default | Description |
|--------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Max `100` |
| `search` | string | — | Matches orderReference, customer name/email, storefront name |
| `paymentStatus` | enum | — | `pending`, `paid`, `failed`, `cancelled`, `refunded` |
| `fulfillmentStatus` | enum | — | `pending`, `processing`, `shipped`, `delivered`, `cancelled` |
| `needsLogistics` | `true` | — | When `true`, only **paid** orders that still need a successful Fez shipment |
| `fulfilledBy` | enum | — | `vendor` or `platform`. Platform orders are catalog products the platform ships (see 5.5). Orders from before catalog support count as `vendor` |

Every order object now has `fulfilledBy` (`"vendor"` or `"platform"`, missing on old orders = `vendor`) and `checkoutReference` (shared by the orders created from one checkout). Show a "Platform" badge for `fulfilledBy: "platform"`.

**Recommended queue filter**

```http
GET /api/admin/orders?needsLogistics=true&paymentStatus=paid&page=1&limit=20
```

**Success `data` shape**

```json
{
  "orders": [
    {
      "_id": "...",
      "orderReference": "ORD-...",
      "paymentStatus": "paid",
      "fulfillmentStatus": "pending",
      "customer": { "name": "...", "email": "..." },
      "storefrontName": "...",
      "subtotal": 15000,
      "totalAmount": 15000,
      "needsLogistics": true,
      "canDispatch": true,
      "latestShipment": {
        "_id": "...",
        "status": "failed",
        "attemptNumber": 1,
        "lastError": "Fez authentication failed"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "pages": 3
  }
}
```

---

### 5.2 Get order (dispatch modal)

```http
GET /api/admin/orders/:id
```

`:id` = MongoDB ObjectId (24 hex chars).

**Success `data` shape**

```json
{
  "order": { "...full order document..." },
  "logisticsPrefill": {
    "provider": "fez",
    "pickup": {
      "state": "",
      "address": "Vendor street address",
      "name": "Vendor Business Name",
      "phone": "08012345678"
    },
    "dropoff": {
      "state": "Lagos",
      "address": "line1, line2, city",
      "name": "Customer Name",
      "phone": "",
      "email": "customer@example.com",
      "city": "Ikeja"
    },
    "weightKg": 1,
    "declaredValue": 15000,
    "itemDescription": "2x T-Shirt, 1x Mug",
    "additionalDetails": "Near landmark",
    "fragile": false
  },
  "latestShipment": null,
  "needsLogistics": true,
  "canDispatch": true
}
```

**Prefill notes for UI**

- **`pickup.state`** is often **empty** until vendors have a dedicated pickup state field — admin **must** select a Fez state for pickup.
- **`dropoff.phone`** may be empty if checkout did not collect phone — **required** before dispatch (see validation).
- **`declaredValue`** defaults to order `subtotal` (goods value for Fez, not shipping).

---

### 5.3 Dispatch logistics

```http
POST /api/admin/orders/:id/logistics/dispatch
Content-Type: application/json
```

**Body** — use the same shape as `logisticsPrefill` after admin edits (`DispatchLogisticsBody`).

**Example**

```json
{
  "provider": "fez",
  "pickup": {
    "state": "Lagos",
    "address": "12 Vendor Street, Ikeja",
    "name": "Acme Gifts Ltd",
    "phone": "08011112222"
  },
  "dropoff": {
    "state": "FCT",
    "address": "Plot 5, Central Area",
    "city": "Abuja",
    "name": "Jane Doe",
    "phone": "08033334444",
    "email": "jane@example.com"
  },
  "weightKg": 2,
  "declaredValue": 15000,
  "itemDescription": "2x T-Shirt, 1x Mug",
  "additionalDetails": "Call on arrival",
  "fragile": false
}
```

**Field validation (server)**

| Field | Rule |
|--------|------|
| `pickup.state`, `dropoff.state` | Non-empty string (must match Fez state names) |
| `pickup.address`, `dropoff.address` | 1–500 chars |
| `pickup.name`, `dropoff.name` | 1–200 chars |
| `pickup.phone`, `dropoff.phone` | 7–30 chars |
| `dropoff.email` | Optional, valid email |
| `weightKg` | Integer 1–1000 |
| `declaredValue` | Number ≥ 0 |
| `itemDescription` | 1–1000 chars |
| `additionalDetails` | Optional, max 500 |
| `fragile` | Optional boolean, default false |

**Success `data` shape**

```json
{
  "message": "Logistics dispatched successfully",
  "order": {
    "_id": "...",
    "orderReference": "ORD-...",
    "fulfillmentStatus": "processing",
    "activeShipmentId": "..."
  },
  "shipment": {
    "_id": "...",
    "status": "created",
    "externalId": "ASAC27012319",
    "provider": "fez",
    "attemptNumber": 1,
    "subsidized": true,
    "uniqueId": "ORD-...",
    "pickup": { ... },
    "dropoff": { ... },
    "weightKg": 2,
    "declaredValue": 15000,
    "dispatchedAt": "2026-03-23T10:00:00.000Z"
  }
}
```

Display **`shipment.externalId`** to admins as the **Fez order / tracking reference** (not `orderReference`).

**Error cases**

| Situation | Typical HTTP | What UI should do |
|-----------|--------------|-------------------|
| Order not paid | 400 validation | Hide dispatch; show payment status |
| Already has active Fez shipment | 409 conflict | Show `externalId`; disable dispatch |
| Missing/invalid body | 400 `VALIDATION_ERROR` | Show field errors |
| Fez / network failure | 4xx/5xx | Show error; allow retry if `canDispatch` still true; show `latestShipment.lastError` on refresh |

On Fez failure, a **`failed`** shipment row is saved; the order remains **paid**. Refresh order detail and retry dispatch (attempt 2 uses `uniqueId` like `ORD-XXX-2` internally).

### 5.4 Live tracking

Call this after a shipment is **`created`** and has an **`externalId`** (Fez order number). The backend calls Fez `GET /order/track/{orderNumber}` and returns the current status plus the delivery timeline. For **vendor-fulfilled** orders it does **not** change `fulfillmentStatus`. For **platform-fulfilled** orders (`fulfilledBy: "platform"`) it also updates the order: `in_transit` moves it to `shipped`, and `delivered` moves it to `delivered` and pays the vendor's margin (see 5.5). The response then includes the order's current `fulfillmentStatus`, and `syncError` if that update failed (call track again to retry).

```http
GET /api/admin/orders/:id/logistics/track
Authorization: Bearer <adminAccessToken>
```

**Success `data`**

```json
{
  "shipmentId": "...",
  "orderReference": "ORD-...",
  "provider": "fez",
  "externalId": "1T7002122309",
  "status": "in_transit",
  "providerStatus": "Dispatched",
  "history": [
    {
      "status": "Dispatched",
      "at": "2023-12-02T12:14:40.000Z",
      "description": "Your package is on its way to the delivery address and is en route to the customer"
    },
    {
      "status": "Picked-Up",
      "at": "2023-12-02T12:14:09.000Z",
      "description": "Our rider has picked-up your item and is heading back to the office"
    }
  ],
  "order": {
    "orderNo": "1T7002122309",
    "recipientName": "Ada Okonkwo",
    "recipientAddress": "10 Example Street, Abuja",
    "recipientState": "FCT",
    "senderName": "Vendor Shop",
    "senderAddress": "12 Pickup Road, Lagos",
    "createdAt": "2023-12-02T05:14:09.000Z",
    "timezone": "Africa/Lagos",
    "proofOfDelivery": null
  }
}
```

| Field | Use in UI |
|-------|-----------|
| `providerStatus` | Fez label, e.g. `Picked-Up`, `Dispatched`, `Delivered` |
| `status` | Canonical badge: `pickup_pending`, `in_transit`, `delivered`, `returned`, `cancelled`, `failed`, `created` |
| `history` | Timeline, newest first (Fez order). `at` is ISO-8601 |
| `order.proofOfDelivery` | Show the link when Fez returns a URL; `null` means none yet |

**Error cases**

| Situation | Typical HTTP | What UI should do |
|-----------|--------------|-------------------|
| No created shipment / missing Fez order number | 400 validation | Hide track; show dispatch state |
| Order not found | 404 | Back to the queue |
| Fez / network failure | 4xx/5xx | Show `message`; keep the last timeline if you cached it |

Show **Track** only when `latestShipment.status === "created"` and `latestShipment.externalId` is set.

### 5.5 Platform-fulfilled orders (catalog products)

When a shopper buys a vendor's catalog products, those items become their own order with `fulfilledBy: "platform"`. The platform ships them, so the admin dispatches them like any other order, with two differences:

- **Pickup is prefilled with the platform address** (from server config, see section 9) instead of the vendor's address. Fields not configured on the server come back blank for you to fill in.
- **Delivery pays the vendor.** The vendor earns the difference between their selling price and the wholesale price (`order.catalogEconomics.vendorMargin`), credited once when the order becomes `delivered`. The platform keeps `catalogEconomics.wholesaleTotal`. No fee is taken on top.

A shopper who buys catalog products together with the vendor's own products pays once but gets **two orders** (same `checkoutReference`): one `vendor`, one `platform`. Each appears separately in the queue.

How a platform order reaches `delivered`:

1. **Tracking** (5.4) does it automatically once Fez reports delivery.
2. **Manually**, when tracking lags or the order must be cancelled:

```http
PATCH /api/admin/orders/:id/fulfillment
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{ "fulfillmentStatus": "delivered" }
```

`fulfillmentStatus` is one of `processing`, `shipped`, `delivered`, `cancelled`. Success `data`: `{ order }`.

| Rule | Behavior |
|------|----------|
| Order must be platform-fulfilled and paid | Otherwise `400` (vendors manage their own orders) |
| Cannot move backwards (for example `shipped` to `processing`) | `400` |
| `delivered` and `cancelled` are final | Changing them returns `400` |
| Sending `delivered` again | Safe. If the first margin credit failed, this retries it. It never pays twice |

`order.earningsCredited` is `true` once the margin has been paid, and `order.earnings` holds the credited amount (for platform orders `earnings.grossAmount` is the vendor's margin, not the order total).

> **Cancelling does not refund the shopper.** There is no refund flow yet, so a cancelled platform order must be refunded manually in Paystack. No wallet reversal is ever needed, because the vendor's margin is only paid on delivery.

#### API orders (`channel: "api"`)

Vendors can also buy catalog products through the API (`POST /v1/orders`). Those orders reach you in the same queue and are always `fulfilledBy: "platform"`, but they differ from storefront orders:

| | Storefront platform order | API order |
|---|---|---|
| `channel` | `storefront` (or missing on old orders) | `api` |
| Storefront fields (`storefrontId`, `storefrontSlug`, `storefrontName`) | Present | **Absent**. Do not assume they exist (search results and list columns must tolerate this) |
| `paymentMethod` | `paystack` | `wallet` (debited from the vendor's funded balance when the order was placed) |
| `customer` / `deliveryAddress` | The shopper | The vendor's own customer, entered by the integrator. `customer.phone` and `deliveryAddress.state` are always present |
| `externalReference` | Absent | The integrator's own reference. Show it next to the order reference |
| Delivered | Pays the vendor's margin | **Pays nothing** (`catalogEconomics.vendorMargin` is `0`) |
| Cancelled | Refund the shopper manually in Paystack | **The vendor's wallet is credited back automatically**, once (`paymentStatus` becomes `refunded`) |

Cancelling an API order with `PATCH /api/admin/orders/:id/fulfillment` refunds the wallet immediately, whatever status it had reached, so confirm with the admin before cancelling an order that is already dispatched. If the refund fails the call returns an error and the order stays `cancelled`; send `cancelled` again to retry. It never refunds twice. A cancelled order cannot be dispatched.

The vendor can also cancel an API order themselves, but only while it is still `pending` and not dispatched.

---

## 6. Public logistics helpers (no auth)

Use these in the admin dispatch form for **state dropdowns**. Optional quote for internal cost display only (not charged to customer).

### 6.1 Nigerian states (Fez)

```http
GET /api/public/logistics/states?provider=fez
```

**Success `data`**

```json
{
  "provider": "fez",
  "states": [
    { "name": "Lagos", "country": "NG" },
    { "name": "FCT", "country": "NG" }
  ]
}
```

Bind **`name`** to `pickup.state` and `dropoff.state` — must match Fez exactly.

### 6.2 Delivery cost quote (optional, ops only)

```http
POST /api/public/logistics/quote
```

```json
{
  "pickup": { "state": "Lagos" },
  "dropoff": { "state": "FCT" },
  "weightKg": 2
}
```

**Success `data`**

```json
{
  "provider": "fez",
  "currency": "NGN",
  "amount": 6756.25,
  "eta": "2 - 5 day(s)"
}
```

`amount` is Fez **totalCost** (platform cost; **do not** add to customer checkout in the current product phase).

---

## 7. UI implementation checklist

### Orders queue page

- [ ] Table with columns: `orderReference`, `storefrontName`, `customer.name`, `paymentStatus`, `fulfillmentStatus`, logistics badge, `paidAt`, actions.
- [ ] Default filter: `needsLogistics=true` (toggle to show all orders).
- [ ] Logistics badge from `latestShipment`:
  - None → **“Not dispatched”**
  - `failed` → **“Dispatch failed”** (tooltip `lastError`)
  - `created` + `externalId` → **“Fez: {externalId}”**
- [ ] **Dispatch** button only when `canDispatch === true`.

### Dispatch modal / page

- [ ] Load `GET /api/admin/orders/:id` on open.
- [ ] Initialize form from `logisticsPrefill`.
- [ ] Load states into two selects (pickup / dropoff).
- [ ] Highlight empty **pickup.state**, **dropoff.state**, **dropoff.phone** before submit.
- [ ] Show read-only order summary: items, `subtotal`, `totalAmount`, `deliveryAddress`.
- [ ] Label: **“Delivery is free to the customer; platform pays Fez.”**
- [ ] Submit → `POST .../logistics/dispatch` with full body.
- [ ] On success: toast + show `externalId` + set `canDispatch` false.
- [ ] On error: show message; keep form editable for retry.

### After dispatch

- [ ] `fulfillmentStatus` may become `processing` — reflect in order detail.
- [ ] **Track** button when `latestShipment.status === "created"` and `externalId` is set → `GET .../logistics/track`.
- [ ] Render `providerStatus` as the live badge and `history` as a timeline (newest first). Show `order.proofOfDelivery` when it is a URL.
- [ ] Tracking does **not** update `fulfillmentStatus`. Webhooks are still not wired; refresh track to get the latest Fez status.

---

## 8. What the storefront does **not** do yet

- Checkout does **not** call logistics dispatch.
- Customer **does not** pay shipping.
- Vendor dashboard **does not** dispatch Fez (admin-only for now).
- `GET /api/vendors/orders` is unchanged (no shipment summary on vendor list yet — admin uses `/api/admin/orders`).

Storefront checkout may still send optional `deliveryAddress`; richer collection (required phone/state) can be added later to improve prefill.

---

## 9. Backend configuration (ops, not frontend)

Fez credentials are **server-only** (`.env`):

- `FEZ_BASE_URL` (sandbox default: `https://apisandbox.fezdelivery.co/v1`)
- `FEZ_USER_ID`
- `FEZ_PASSWORD`
- `FEZ_SECRET_KEY`
- `LOGISTICS_DEFAULT_PROVIDER=fez`

If these are missing, dispatch fails at runtime with a configuration/auth error.

The **platform pickup address** used to prefill dispatch for platform-fulfilled (catalog) orders is also server config:

- `PLATFORM_PICKUP_NAME`
- `PLATFORM_PICKUP_PHONE`
- `PLATFORM_PICKUP_ADDRESS`
- `PLATFORM_PICKUP_STATE` (must be a Fez state name, see 6.1)
- `PLATFORM_PICKUP_CITY` (optional)
- `PLATFORM_PICKUP_EMAIL` (optional)

Orders are still accepted if these are unset, and the dispatch form just comes back with a blank pickup for the admin to fill in. Set them before going live.

---

## 10. Quick reference

| Action | Method | Path |
|--------|--------|------|
| Admin login | POST | `/api/admin/login` |
| List orders | GET | `/api/admin/orders` |
| Order + prefill | GET | `/api/admin/orders/:id` |
| Dispatch Fez | POST | `/api/admin/orders/:id/logistics/dispatch` |
| Track Fez shipment | GET | `/api/admin/orders/:id/logistics/track` |
| Update a platform order's status | PATCH | `/api/admin/orders/:id/fulfillment` |
| Fez states | GET | `/api/public/logistics/states` |
| Cost quote (optional) | POST | `/api/public/logistics/quote` |

---

## 11. Example: dispatch flow (fetch)

```typescript
const token = adminAccessToken;

// 1) Queue
const listRes = await fetch(
  `${API_BASE}/api/admin/orders?needsLogistics=true&paymentStatus=paid&page=1&limit=20`,
  { headers: { Authorization: `Bearer ${token}` } }
);
const { data: listData } = await listRes.json();

// 2) Detail + prefill
const orderId = listData.orders[0]._id;
const detailRes = await fetch(`${API_BASE}/api/admin/orders/${orderId}`, {
  headers: { Authorization: `Bearer ${token}` },
});
const { data: detail } = await detailRes.json();

// 3) States for dropdowns
const statesRes = await fetch(`${API_BASE}/api/public/logistics/states`);
const { data: statesData } = await statesRes.json();

// 4) Admin edits detail.logisticsPrefill → payload
const payload: DispatchLogisticsBody = {
  ...detail.logisticsPrefill,
  pickup: {
    ...detail.logisticsPrefill.pickup,
    state: 'Lagos', // admin-selected
  },
  dropoff: {
    ...detail.logisticsPrefill.dropoff,
    phone: '08030000000', // fixed if missing
  },
};

// 5) Dispatch
const dispatchRes = await fetch(
  `${API_BASE}/api/admin/orders/${orderId}/logistics/dispatch`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  }
);
const { data: dispatchData, success, message } = await dispatchRes.json();
if (success) {
  console.log('Fez orderNo:', dispatchData.shipment.externalId);
}
```

---

## 12. Related docs

- Public storefront checkout: `PUBLIC_STOREFRONT_API.md`
- Vendor product/inventory (unchanged for logistics): inventory frontend notes in repo / prior guides

---

*Last updated to match admin order logistics implementation: standalone `Shipment` model, Fez subsidized dispatch, manual admin trigger, live Fez track.*