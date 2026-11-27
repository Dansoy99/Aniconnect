# AniConnect architecture

## Product boundary

AniConnect is a two-sided agricultural marketplace, initially configured for Iloilo but modelled with province, municipality, barangay and nullable coordinates for nationwide expansion. The runtime has four authorization domains: farmer, buyer, business buyer and administrator. Public visitors may discover produce and farmers, but checkout and private workflows require a session.

## Request architecture

- Next.js App Router server components read marketplace data through a query layer.
- REST route handlers under `src/app/api` validate untrusted input with Zod, enforce session, role and record ownership, and call the Drizzle data layer.
- PostgreSQL transactions with `SELECT ... FOR UPDATE` protect stock during checkout. Orders are grouped by farmer so each farmer has one actionable fulfilment workflow.
- Status changes use an explicit transition table; only the permitted actor can advance an order.
- A shared client cart persists to local storage, reconciles quantities against server inventory at checkout, and is cleared only after a confirmed database commit.
- Payments are a provider-neutral ledger. Cash on pickup is a manual settlement state, never a fake online payment. Hosted GCash/Maya remain unavailable until gateway credentials and webhooks are configured.

## Relational relationships

`User` owns one optional farmer, buyer or business profile. A farmer owns farms; a farm has an address and many products and harvest forecasts. A category has many products; a product has images and one inventory record. An order belongs to a buyer and farmer and contains order items, one payment and an optional delivery. A quotation belongs to a business buyer and has quotation items and farmer offers. A conversation has participants and messages; notifications belong to users. Reviews reference a unique completed order. Market prices carry provenance and source. Verification documents, reports, disputes and audit logs support trust operations. Educational resources and announcements are admin-managed content.

UUID primary keys, foreign keys, created/updated timestamps, soft deletion on public content, and indexes on role, category, geography, availability, order status and created dates are defined in both the runtime Drizzle schema and the portable Prisma schema deliverable.

## Folder structure

```text
src/
  app/
    api/                 # authenticated REST workflows and health check
    marketplace/         # discovery, search and map
    product/[id]/        # produce and farmer detail
    checkout/            # inventory-aware checkout
    dashboard/           # role-aware workspaces
    prices/              # provenance-aware market monitoring
    harvests/            # upcoming supply and interest
    resources/           # farmer education library
    assistant/           # modular agricultural help
  components/
    ui/                  # shadcn-style primitives
    marketplace/         # cards, filters, cart and map
    dashboard/           # role workspaces
    motion/              # scroll and entrance scenes
  db/                    # schema, connection and demo seed
  lib/                   # auth, security, validation, payments, AI and queries
prisma/schema.prisma     # normalized Prisma reference schema
 docs/                   # API, security, deployment and roadmap
 tests/                  # unit and end-to-end tests
```

The managed runtime uses Drizzle against PostgreSQL. `prisma/schema.prisma` is supplied as the complete Prisma data-model/migration reference requested for a future Prisma-managed deployment; no duplicate ORM is used at runtime.

## Third-party dependencies

Required for production extras, not for core ordering: S3/Supabase for durable private files; an email provider for verification/recovery; an authorized Philippine payment gateway for GCash/Maya; OSM tile infrastructure with a production usage policy; an AI provider for generative responses. Without AI, clearly labelled offline guidance and writing templates remain functional. Without a payment gateway, only honest manual payment states are available.

## Delivery phases

Phase 1 implements authentication, profiles, verification, listings, discovery, cart, transactional orders, inventory and admin controls. Phase 2 implements business quotations, messaging, reviews, notifications, location discovery and analytics. Phase 3 implements market-price provenance, harvest forecasts and modular insights. Phase 4 requires real provider contracts and webhooks before payment, logistics, subscriptions or LGU integrations can be enabled.

## Pilot risks and mitigations

- **Low bandwidth/shared Android devices:** responsive HTML, paginated queries, optimized remote images, short forms and explicit sign-out.
- **Inventory races:** database row locks and conditional stock updates.
- **False trust claims:** demo badges, private documents, admin-only verification and source-required prices.
- **Delivery uncertainty:** pickup first; farmer delivery quotes a fee explicitly rather than inventing distance charges.
- **Provider outage:** core marketplace has no AI or payment-gateway dependency.
- **Data privacy:** minimum profile data, role-scoped records, hashed credentials/tokens and auditable administrative actions.
