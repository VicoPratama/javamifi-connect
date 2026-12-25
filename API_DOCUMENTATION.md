# API

Base path `/api`. Bodies are JSON. Every response has this shape:

```json
{ "data": {}, "error": null }
{ "data": null, "error": { "code": "VALIDATION_FAILED", "message": "Check the highlighted fields.", "fields": { "email": "…" } } }
```

| Status | Meaning |
|---|---|
| 400 / 422 | Not valid JSON / fields failed validation |
| 401 / 403 | Not signed in / not allowed, or a bad signature |
| 404 / 409 | Not found / conflicts with current data, such as a changed price |
| 429 | Too many requests |
| 502 / 503 | A provider failed / a feature is not configured |

## Public

| Method and path | Purpose |
|---|---|
| `GET /products` | Active products. Query: `search`, `category`, `destination`, `data`, `validity`, `maxPrice`, `inStock`, `5g`, `sort` |
| `GET /products/{slug}` | One product with its options |
| `GET /destinations` | Active destinations |
| `GET /destinations/{code}` | One destination by two-letter code |
| `GET /countries` | Country list and the source that answered |
| `GET /media/{name}` | Locally uploaded image |
| `POST /cart/quote` | Prices a cart: `{ lines: [{ variantId, quantity }], coupon }` |
| `POST /travel-assistant/recommend` | `{ message, context? }`. Returns the reply, the engine used and catalogue plans |

## Orders

**`POST /orders`** creates an order. Limit: 10 a minute.

```json
{
  "name": "Test Traveler", "email": "traveler@example.com", "phone": "+6281234567890",
  "destination": "Japan", "travelDate": "", "paymentMethod": "card",
  "lines": [{ "variantId": "uuid", "quantity": 1 }],
  "coupon": null, "expectedTotal": 15.5, "idempotencyKey": "uuid"
}
```

Returns `201` with `reference` and `token`. The same `idempotencyKey` returns the same order. `409 PRICE_CHANGED` means `expectedTotal` differs from the current price.

**`GET /orders/track?reference=JM-…`** returns an order. Send the email in the `x-order-email` header, which keeps it out of URLs and logs.

## Payments

| Method and path | Purpose |
|---|---|
| `POST /payments/create` | `{ reference, token }`. Returns the Snap page or the simulator page |
| `POST /payments/status` | `{ reference, token }`. Asks Midtrans for the status and returns the order |
| `POST /payments/mock` | Simulator only: `{ reference, token, outcome }` with `success`, `pending`, `decline` or `expire` |
| `POST /payments/webhook` | Midtrans notification |

The webhook checks `SHA512(order_id + status_code + gross_amount + signature secret key)`, then the amount. It returns `outcome`: `applied`, `duplicate` or `ignored`. A bad signature gets 403 and changes nothing.

## Accounts

`POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`. Sign-up always creates a customer.

## Admin

These need an administrator session.

| Path | Methods |
|---|---|
| `/admin/dashboard` | GET |
| `/admin/products`, `/admin/products/{id}` | GET, POST / PATCH, DELETE |
| `/admin/destinations`, `/admin/destinations/{id}` | GET, POST / PATCH, DELETE |
| `/admin/categories`, `/admin/categories/{id}` | GET, POST / PATCH, DELETE |
| `/admin/orders`, `/admin/orders/{id}` | GET / GET, PATCH `{ fulfillmentStatus }` only |
| `/admin/orders/samples` | DELETE, removes seeded sample orders |
| `/admin/payments` | GET |
| `/admin/content` | GET, PATCH |
| `/admin/banners`, `/admin/faqs` and `/{id}` | POST / PATCH, DELETE |
| `/admin/uploads` | POST multipart `file` |
| `/admin/automation`, `/admin/automation/{id}/retry` | GET / POST |

## Automation

**`POST /automation/order-created`** with `{ "reference": "JM-…" }` sends an order event again. It needs an administrator session or the `x-javamifi-secret` header.

### Payload sent to n8n

```json
{
  "eventId": "uuid", "eventType": "payment.succeeded", "occurredAt": "2026-12-25T03:25:16Z", "simulatedPayment": true,
  "order": {
    "reference": "JM-…", "customerName": "…", "customerEmail": "…", "destination": "Japan", "travelDate": null,
    "currency": "IDR", "subtotal": 248000, "discount": 0, "total": 248000,
    "paymentStatus": "paid", "paymentProvider": "mock", "paymentType": null, "transactionRef": "…", "chargeAmountIdr": 248000,
    "items": [{ "name": "Japan Travel eSIM", "category": "esim", "dataGb": 5, "validityDays": 30, "quantity": 1, "lineTotal": 248000 }]
  }
}
```

The workflow must reply `{ "ok": true, "executionId": "…" }`.
