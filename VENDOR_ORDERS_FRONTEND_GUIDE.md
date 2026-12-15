# Vendor Orders — Frontend Integration Guide

This guide covers the **vendor dashboard's orders screens**: listing the orders placed on a vendor's storefronts, opening one, and updating its fulfillment status.

| | |
| :--- | :--- |
| **Who uses it** | Vendors, in the vendor dashboard |
| **Auth** | Vendor Bearer token (`Authorization: Bearer <access_token>`) |
| **Base path** | `/api/vendors/orders` |

Related guides:

- `PUBLIC_STOREFRONT_API.md`: how shoppers place orders.
- `API_ACCESS_AND_CATALOG_FRONTEND_GUIDE.md` section 3C: catalog products, who ships them, and how the vendor earns on them.
- `ADMIN_ORDER_LOGISTICS_FRONTEND_GUIDE.md`: the admin side (dispatch and delivery).

---

## 1. Concepts

### Orders come from checkout, one per shipper

A shopper pays once, but the cart is split by who ships each item. So one checkout can create **two orders** for the same vendor:

| `fulfilledBy` | Contains | Shipped by | Vendor can change status? |
| :--- | :--- | :--- | :--- |
| `vendor` | The vendor's own products | The vendor (admin dispatches the courier) | Yes |
| `platform` | Catalog products the vendor listed | The platform | **No**, read-only |

Orders from the same checkout share a `checkoutReference`. Use it to group them in the UI ("Placed together with ORD-...").

Orders created before catalog support have **no** `fulfilledBy` field. Treat a missing value as `"vendor"`.

### Statuses

| Field | Values |
| :--- | :--- |
| `paymentStatus` | `pending`, `paid`, `failed`, `cancelled`, `refunded` |
| `fulfillmentStatus` | `pending`, `processing`, `shipped`, `delivered`, `cancelled` |

- A new order starts as `paymentStatus: "pending"`, `fulfillmentStatus: "pending"`. Only `paymentStatus` tells you whether the shopper has paid.
- The list includes **unpaid** orders (shoppers who opened the Paystack page and left). For a "to fulfil" queue, filter `paymentStatus=paid`.
- Vendors can only change the status of **paid** orders.

### Money

| Order | Vendor is credited | When |
| :--- | :--- | :--- |
| `vendor` | Order total minus the platform fee | When payment is confirmed |
| `platform` | Selling price minus wholesale (the margin) | When the order is **delivered** |

`earningsCredited` is `true` once the vendor has been credited. For platform orders it stays `false` until delivery, so show the expected margin (`catalogEconomics.vendorMargin`) as **Pending** until then. Cancelled platform orders never pay out.

Marking a vendor order `delivered` or `cancelled` has **no effect on money**. The vendor was already credited at payment, and there is no refund flow yet.

---

## 2. TypeScript Types

```typescript
export type OrderPaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
export type OrderFulfillmentStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';
export type OrderFulfilledBy = 'vendor' | 'platform';

export interface VendorOrderItem {
  /** Missing on old orders; treat as 'own'. */
  source?: 'own' | 'catalog';
  /** The vendor's product. Absent on catalog lines. */
  productId?: string;
  /** Catalog lines: the catalog product's slug. */
  catalogProductId?: string;
  /** Catalog lines with variants. */
  variantKey?: string;
  /** Catalog lines: platform's per-unit price at purchase time. Vendor-only; never show shoppers. */
  wholesaleUnitPrice?: number;
  inventoryId?: string;
  name: string;
  variantSku?: string;
  variantLabel?: string;
  quantity: number;
  /** What the shopper paid per unit. */
  unitPrice: number;
  totalPrice: number;
  image?: string;
}

export interface VendorOrder {
  _id: string;
  orderReference: string;
  /** Shared by the orders created from one checkout. Missing on old orders. */
  checkoutReference?: string;
  /** Absent on API orders (see below). */
  storefrontId?: string;
  storefrontSlug?: string;
  storefrontName?: string;
  /** Missing on old orders; treat as 'storefront'. */
  channel?: 'storefront' | 'api';
  /** API orders: your own reference for the order. */
  externalReference?: string;
  vendorId: string;
  customer: { name: string; email: string; phone?: string };
  deliveryAddress?: {
    line1: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  items: VendorOrderItem[];
  subtotal: number;
  totalAmount: number;
  paymentStatus: OrderPaymentStatus;
  /** `wallet` for API orders. */
  paymentMethod: 'paystack' | 'wallet';
  /** API orders: how the wallet was charged and refunded. */
  walletPayment?: { amount: number; transactionRef: string; refundTransactionRef?: string };
  paidAt?: string;
  cancelledAt?: string;
  refundedAt?: string;
  fulfillmentStatus: OrderFulfillmentStatus;
  /** Missing on old orders; treat as 'vendor'. */
  fulfilledBy?: OrderFulfilledBy;
  /** Platform orders only. */
  catalogEconomics?: {
    /** What the platform keeps. */
    wholesaleTotal: number;
    /** What the vendor earns once the order is delivered. */
    vendorMargin: number;
  };
  /** True once the vendor has been credited (at payment for vendor orders, on delivery for platform orders). */
  earningsCredited: boolean;
  earnings?: {
    /** Vendor orders: the order total. Platform orders: the vendor's margin. */
    grossAmount: number;
    feeCharged: number;
    netCredited: number;
    vendorTransactionRef?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface VendorOrdersPage {
  orders: VendorOrder[];
  pagination: { page: number; limit: number; total: number; pages: number };
}
```

> The order objects are returned as stored, so the identifier is **`_id`** (there is no `id`). Fields such as `paystackReference`, `metadata`, and `__v` may also be present. Ignore them.

---

## 3. Endpoints

### 3.1 List orders

```http
GET /api/vendors/orders
Authorization: Bearer <access_token>
```

Newest first.

**Query parameters** (all optional)

| Param | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Max `100` |
| `storefrontId` | ObjectId string | | Only orders from one storefront |
| `paymentStatus` | enum | | `pending`, `paid`, `failed`, `cancelled`, `refunded` |
| `fulfillmentStatus` | enum | | `pending`, `processing`, `shipped`, `delivered`, `cancelled` |
| `fulfilledBy` | enum | | `vendor` or `platform`. `vendor` also includes old orders with no `fulfilledBy` |
| `search` | string | | Case-insensitive match on order reference, customer name, customer email, or storefront name. Max 200 chars |

**Success `data`** (`200`)

```json
{
  "orders": [
    {
      "_id": "6741a0b5c2d3e4f5a6b7c8d9",
      "orderReference": "ORD-ABCD1234-EF5678",
      "checkoutReference": "CHK-LZ8K2M-9Q1WXA",
      "storefrontId": "671641bb9f1b2c0012340001",
      "storefrontSlug": "premium-gifts",
      "storefrontName": "Premium Gifts Co.",
      "customer": { "name": "Ada Okonkwo", "email": "ada@example.com", "phone": "+2348012345678" },
      "deliveryAddress": { "line1": "10 Example Street", "city": "Abuja", "state": "FCT", "country": "Nigeria" },
      "items": [
        {
          "source": "catalog",
          "catalogProductId": "cotton-tee-a1b2c3",
          "variantKey": "sku:tee-xl",
          "wholesaleUnitPrice": 5000,
          "name": "Cotton Tee",
          "variantSku": "TEE-XL",
          "variantLabel": "XL",
          "quantity": 2,
          "unitPrice": 8000,
          "totalPrice": 16000
        }
      ],
      "subtotal": 16000,
      "totalAmount": 16000,
      "paymentStatus": "paid",
      "paymentMethod": "paystack",
      "paidAt": "2026-12-13T00:12:00.000Z",
      "fulfillmentStatus": "pending",
      "fulfilledBy": "platform",
      "catalogEconomics": { "wholesaleTotal": 10000, "vendorMargin": 6000 },
      "earningsCredited": false,
      "createdAt": "2026-12-13T00:10:41.000Z",
      "updatedAt": "2026-12-13T00:12:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
}
```

An empty result is `{ "orders": [], "pagination": { ..., "total": 0, "pages": 0 } }`, not an error.

### 3.2 Get one order

```http
GET /api/vendors/orders/:id
Authorization: Bearer <access_token>
```

`:id` is the order's `_id` (not `orderReference`). Success `data` is a single `VendorOrder`.

There is no endpoint that returns the sibling orders of a checkout. To show them, call the list endpoint with `search=<orderReference>` or group the list you already have by `checkoutReference`.

### 3.3 Update fulfillment status

```http
PATCH /api/vendors/orders/:id/fulfillment
Authorization: Bearer <access_token>
Content-Type: application/json

{ "fulfillmentStatus": "shipped" }
```

`fulfillmentStatus` is one of `pending`, `processing`, `shipped`, `delivered`, `cancelled`. Success `data` is the updated `VendorOrder`.

Rules:

| Rule | What happens |
| :--- | :--- |
| Order is `fulfilledBy: "platform"` | `403`. Platform orders are updated by the platform. Hide the control |
| Order is not `paymentStatus: "paid"` | `404` `ORDER_NOT_FOUND` ("Order not found or payment not completed"). Hide the control for unpaid orders |
| Order belongs to another vendor | `404` `ORDER_NOT_FOUND` |
| Any other transition | Allowed. There is no forward-only rule for vendor orders, so the UI should offer sensible next steps (for example `pending` to `processing` to `shipped` to `delivered`) |

Updating a status does not notify the shopper, move money, or create a shipment. Courier dispatch is done by the admin (see the admin guide).

---

## 4. Errors

Handle both error shapes (see `API_ACCESS_AND_CATALOG_FRONTEND_GUIDE.md` section 1 and section 9).

| HTTP | Code | When |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Bad query or body (unknown status value, `limit` over 100, malformed `storefrontId`). Shape A with a field list |
| `400` | `INVALID_ID` | `:id` is not a valid ObjectId |
| `401` | `TOKEN_REQUIRED`, `TOKEN_EXPIRED`, `INVALID_TOKEN` | Missing or bad token. Refresh on `TOKEN_EXPIRED` |
| `403` | `INSUFFICIENT_PERMISSIONS` | Token is not a vendor token |
| `403` | (Shape B) | PATCH on a platform-fulfilled order. Show `error.message` |
| `404` | `ORDER_NOT_FOUND` | No such order for this vendor, or (PATCH) the order is not paid |

---

## 5. Suggested UI

**Orders list**

- Tabs or filters: *To fulfil* (`paymentStatus=paid&fulfillmentStatus=pending`), *Shipped*, *Delivered*, *All*. Add a second filter for `fulfilledBy` (All, Mine, Platform).
- Row: order reference, customer name, storefront, item count, `totalAmount`, a payment badge, a fulfillment badge, and a **"Fulfilled by 85gifts"** tag for `platform` orders.
- For platform orders, show the margin instead of the order total in an "Earnings" column, labelled **Pending** until `earningsCredited` is `true`.
- Debounce `search` by about 300 ms and reset `page` to 1 when any filter changes.

**Order detail**

- Customer and delivery address, items (`image`, `name`, `variantLabel`, `quantity`, `unitPrice`, `totalPrice`).
- For platform orders, an extra block: shopper paid, wholesale (`catalogEconomics.wholesaleTotal`), and your margin (`catalogEconomics.vendorMargin`). Per-line wholesale is on `items[].wholesaleUnitPrice`.
- A status control (a select or "Mark as shipped" button) only when `fulfilledBy !== "platform"` and `paymentStatus === "paid"`. Otherwise show the status as read-only text.
- When `checkoutReference` is set, show other orders sharing it as links.

**Example fetch helper**

```typescript
export async function listVendorOrders(
  params: {
    page?: number;
    limit?: number;
    storefrontId?: string;
    paymentStatus?: OrderPaymentStatus;
    fulfillmentStatus?: OrderFulfillmentStatus;
    fulfilledBy?: OrderFulfilledBy;
    search?: string;
  },
  token: string
): Promise<VendorOrdersPage> {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') qs.set(key, String(value));
  }
  const res = await fetch(`/api/vendors/orders?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  if (!res.ok) throw body; // pass to normalizeError()
  return body.data;
}

export async function updateOrderStatus(
  id: string,
  fulfillmentStatus: OrderFulfillmentStatus,
  token: string
): Promise<VendorOrder> {
  const res = await fetch(`/api/vendors/orders/${id}/fulfillment`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fulfillmentStatus }),
  });
  const body = await res.json();
  if (!res.ok) throw body;
  return body.data;
}
```

---

## 5A. API orders

Orders the vendor's own server places with `POST /v1/orders` (see `API_ACCESS_AND_CATALOG_FRONTEND_GUIDE.md` section 7A) show up in the same list. They are recognisable by `channel: "api"`, and they differ from storefront orders in these ways:

- **No storefront fields.** `storefrontId`, `storefrontSlug`, and `storefrontName` are missing. The `storefrontId` filter never matches them, so show them under an "API" source instead of a storefront name, and null-check these fields everywhere.
- **Paid from the wallet** (`paymentMethod: "wallet"`), already `paid` when they appear. `totalAmount` is the wholesale cost that was debited. The `customer` and `deliveryAddress` belong to the vendor's own customer.
- **Platform-fulfilled and read-only**, like catalog orders from a storefront. The vendor cannot change their status here. They can cancel through the API while the order is still `pending`.
- **No earnings.** The vendor charged their own customer, so nothing is credited on delivery. Do not show a "pending margin" for `channel: "api"` orders (`earningsCredited` is already `true` and `earnings` is absent).
- **Cancelled orders are refunded to the wallet.** `paymentStatus` becomes `refunded`, and the wallet shows a `catalog_order_refund` credit.

Filter the list with `fulfilledBy=platform` to include them. There is no dedicated `channel` filter yet.

---

## 6. Things to Know

- **No refunds yet.** Setting `cancelled` does not refund the shopper or reverse the vendor's earnings on a vendor order. Cancelling is a label only.
- **No shipment info on vendor orders.** Courier tracking and dispatch live in the admin dashboard. The vendor endpoints do not return shipment status.
- **Pagination totals** are for the current filters. Use `pagination.pages` to disable "next".
- **Platform orders are never editable by vendors**, including when the platform marks them delivered. The vendor sees the change on the next fetch. There is no push or webhook to the dashboard, so poll or refetch on focus.

---

## 7. Quick Reference

| Action | Method | Path |
| :--- | :--- | :--- |
| List orders | GET | `/api/vendors/orders` |
| Get one order | GET | `/api/vendors/orders/:id` |
| Update fulfillment status (vendor-fulfilled only) | PATCH | `/api/vendors/orders/:id/fulfillment` |
