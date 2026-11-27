# AniConnect REST API

All mutations expect JSON unless noted, same-origin browser requests, and an `ani_session` HttpOnly cookie. Zod validates input. Errors use `{ "error": "message" }` with 400 validation, 401 authentication, 403 role/ownership, 404 missing record, 409 invalid state, 422 unavailable provider, or 429 rate limiting. Private responses must not be cached by an intermediary.

## Authentication

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public, rate-limited | Create buyer/farmer/business account and email token |
| POST | `/api/auth/login` | Public, rate-limited | Verify bcrypt password and create opaque session |
| POST | `/api/auth/logout` | Session | Delete server session and cookie |
| GET | `/api/auth/me` | Optional session | Safe current-user fields |
| GET | `/api/auth/verify?token=…` | Token holder | Consume one-time email token |
| POST | `/api/auth/recovery` | Public/token, rate-limited | `action: request` or `action: reset`; generic account response |

Passwords require 10+ characters, uppercase and a number. Passwords and raw session/recovery tokens are never stored directly.

## Discovery and farm supply

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/products` | Public | `q`, `category`, `municipality`, `minPrice`, `maxPrice`, `page`, `limit`, `sort`; paginated |
| POST | `/api/products` | Farmer | Create inventory and image; unverified listings remain paused |
| PATCH/DELETE | `/api/products/:id` | Owning farmer | Update price/stock/status or soft archive |
| PATCH | `/api/farms/:id` | Owning farmer | Description, coordinates and explicit delivery rule |
| GET/POST | `/api/harvests` | Public / farmer | List or publish expected harvest |
| POST | `/api/harvests/:id/interest` | Buyer/business | Upsert non-binding quantity interest |

Product units: `kg`, `sack`, `crate`, `bundle`, `piece`, `ton`, `liter`. Price and quantity are decimal strings in database records and validated numbers at the API boundary.

## Orders and trust

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET/POST | `/api/orders` | Scoped session / buyer or business | List own orders or transactionally submit cart |
| POST | `/api/orders/:id/status` | Buyer/farmer participant; admin dispute resolution | Advance explicit state machine |
| GET | `/api/orders/:id/invoice` | Participant/admin | Printable receipt HTML; not proof of electronic payment |
| POST | `/api/orders/:id/payment` | Owning farmer | Audited manual cash/bank receipt attestation |
| POST | `/api/reviews` | Completed-order buyer | One review per order; recalculate farmer aggregate |
| GET/POST/PATCH | `/api/notifications` | Owner | List and mark read |
| GET/POST | `/api/messages` | Participant | List conversations/thread or start/reply |
| POST | `/api/reports` | Session | Report a listing |
| PATCH | `/api/reports` | Admin | Resolve with audited note |

Checkout body:

```json
{
  "items": [{ "productId": "uuid", "quantity": 2.5 }],
  "fulfilmentMethod": "pickup",
  "paymentMethod": "cash_on_pickup",
  "deliveryAddress": "Required only for farmer_delivery",
  "notes": "Optional grade or timing request"
}
```

Duplicate items are merged, IDs sorted for lock ordering, inventory locked `FOR UPDATE`, availability checked, orders grouped by farmer, and stock/payment/delivery/notifications committed together. Fees come from the farm's configured rule, never the browser. Online methods return unavailable until a real gateway adapter exists.

## Business sourcing

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET/POST | `/api/quotations` | Farmer/business or verified business | Open RFQs / create bulk recurring RFQ |
| POST | `/api/quotations/:id/offers` | Farmer | Create or revise own offer |
| POST | `/api/quotations/:id/accept` | Owning business | Accept valid offer, decline others and create order |

RFQ acceptance preserves requested scope but does not falsely deduct unrelated listing inventory. Payment remains pending.

## Administration and intelligence

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/admin/verifications` | Admin | Approve/reject farmer or business with notes |
| PATCH | `/api/admin/users` | Admin | Suspend/restore and revoke suspended sessions |
| POST | `/api/admin/content` | Admin | `kind`: `price`, `resource`, `announcement`, `category` |
| POST | `/api/uploads` | Farmer/business | Multipart private JPEG/PNG/PDF, max 5 MB |
| GET | `/api/documents/:id` | Owner/admin | Authorized private download, no public URL |
| POST | `/api/ai/assistant` | Public, rate-limited | `question`, `language`: en/fil/hil; labelled AI/offline result |
| POST | `/api/ai/description` | Farmer | Reviewable description draft; labelled offline/provider mode |
| POST | `/api/ai/price-insights` | Public, rate-limited | Analyze only stored price points; statistical/AI mode disclosed |
| GET | `/api/health` | Public | Runtime/database health |

External verified prices require `sourceName` and a valid public `sourceUrl`. Demo data can only originate from the explicitly labelled seed. Administrative changes create audit records.
