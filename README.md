# AniConnect

**From Filipino Farms to Every Filipino Table.**  
A production-minded, mobile-first agricultural marketplace designed for an Iloilo pilot and nationwide expansion.

## What works

- Secure email/password accounts for farmers, households, business buyers and administrators; bcrypt hashing, opaque hashed session tokens, server-side RBAC, email verification and recovery token workflows.
- Farmer/farm profiles, private verification-document upload, admin review, listings, stock editing, harvest dates and forecasts, pickup or farmer-managed delivery rules.
- Search, category/location/price filters, pagination, sorting, Leaflet/OpenStreetMap farm maps and browser-only distance filtering.
- Persistent cart and transactional checkout grouped by farmer. Inventory rows are locked, quantities rechecked and decremented atomically. Eligible rejection/cancellation returns stock.
- Pending → accepted → preparing → pickup/delivery → completed workflow, cancellation, disputes, notifications, messages and printable receipts.
- Verified-completed-purchase reviews with quality, communication and fulfilment ratings.
- Business verification, bulk and recurring RFQs, farmer offers, offer comparison and conversion into an accepted order.
- Farmer sales/inventory analytics, best sellers, six-month Recharts, CSV export and admin marketplace monitoring.
- Market-price provenance, supplier comparison, price history and actual search/order demand aggregates.
- Admin account suspension, categories, sourced reference prices, educational publishing, announcements, reports and audit logs.
- Modular farming assistant and description support. Offline guidance/templates are explicitly labelled; AI and payments are never simulated.
- English UI with Filipino/Hiligaynon assistant targets and resource language fields ready for broader localization.

All seeded people, farms, certifications, prices, reviews and transactions are **fictional demo data** and visibly labelled. No real payment is processed.

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, shadcn-style UI primitives, Lucide, PostgreSQL, Drizzle runtime ORM, Recharts, Leaflet, Framer Motion, Zod, bcrypt, S3-compatible private storage, Vitest and Playwright.

The managed application runtime intentionally uses one ORM: Drizzle (`src/db/schema.ts`). A complete Prisma reference model and migration strategy are included in `prisma/schema.prisma` for teams standardizing a separate deployment on Prisma; it is not used to perform duplicate runtime queries.

## Setup

1. Use Node.js 22 LTS and PostgreSQL 16+.
2. Install dependencies: `npm install`.
3. Copy `.env.example` to `.env` and set a strong `SESSION_SECRET` and `DATABASE_URL`.
4. Apply the schema in development: `npx drizzle-kit push`.
5. Seed fictional data: `npx tsx src/db/seed.ts`.
6. Start: `npm run dev` and open `http://localhost:3000`.
7. Production check: `npm run build && npm run start`.

Health check: `GET /api/health`.

## Fictional demo sign-ins

Password for every seeded account: `AniDemo2026!` (override with `DEMO_ACCOUNT_PASSWORD` before seeding).

| Role | Email | Suggested test |
|---|---|---|
| Household | `buyer@aniconnect.demo` | Basket, pending order, receipt, completed-order review |
| Farmer | `miguel@aniconnect.demo` | Accept order, prepare, stock, analytics, messages |
| Business | `business@aniconnect.demo` | Compare RFQ offers, accept quote, recurring RFQ |
| Admin | `admin@aniconnect.demo` | Verification queue, users, sourced prices, audit log |
| Pending farmer | `eden@aniconnect.demo` | Private document upload and paused listing workflow |

Never seed or reuse these accounts in a public production environment.

## Database and migrations

UUID primary keys, timestamps, foreign keys, unique constraints and common-search indexes live in `src/db/schema.ts`. Public content uses soft deletion where appropriate. Receipts preserve product/price snapshots. Order checkout and status changes use transactions.

- Development: `npx drizzle-kit push`.
- Generate reviewed SQL migrations: `npx drizzle-kit generate --name descriptive_change`.
- Deploy migrations before the application with your migration runner; never use interactive `push` as an unreviewed production migration.
- Prisma-managed alternative: configure the equivalent mappings, run `npx prisma migrate dev --name init` locally, commit `prisma/migrations`, then use `npx prisma migrate deploy` during release. Do not point Prisma and Drizzle migration baselines at the same tables without an explicit introspection/baselining plan.

Backup and restore drills are required before a pilot. See `docs/ARCHITECTURE.md` for relationships and folder structure and `docs/API.md` for REST contracts.

## Testing

```bash
npx next typegen
npm exec tsc -- --noEmit
npx vitest run
npx playwright install chromium
# Apply schema and seed first, then Playwright starts the app if needed:
npx playwright test
npm run build
```

Unit tests cover order transitions, distance calculations, payment availability and offline AI disclosure. E2E tests cover public discovery, cart interaction and role sign-in. Before production also test concurrent checkout with two buyers, webhook signatures with the chosen provider, Android low-bandwidth flows, keyboard navigation, and authorization with cross-account IDs.

## Third-party configuration

- **Email:** required to deliver verification/recovery links in production. Local development displays one-time links explicitly as development fallbacks.
- **S3:** set all `S3_*` values for durable private documents. Without them, local `.data` storage is development-only; set `REQUIRE_S3=true` to prevent a mistaken production fallback.
- **Maps:** OSM tiles work for development. Follow the tile provider's production usage policy or arrange a supported tile service.
- **AI:** `OPENAI_API_KEY` enables labelled provider responses; without it, curated offline guidance remains available.
- **Payments:** no GCash/Maya charge is possible until an authorized gateway, sandbox contract, signed webhooks and reconciliation are implemented. Cash/manual transfer states are attestations, never gateway success.

## Deployment

Use Vercel for the web application and managed PostgreSQL in the same region. Set secrets in the hosting environment, run reviewed migrations, configure durable S3 and email, run a backup, deploy, then verify `/api/health`, registration, login, cross-role denial, checkout and receipt access. Use a custom app URL for secure cookies/origin checks. Serverless local files are ephemeral, so production S3 is mandatory. Add a queue/rate-limit store shared across instances before high traffic; the included limiter is a per-process safety net.

Detailed launch checklist: `docs/SECURITY.md`. Product phases and commercialization boundaries: `docs/ROADMAP.md`.

## Current limitations

The included rate limiter is in-memory; production needs Redis or an edge equivalent. Email sending is a provider boundary rather than a configured service. There is no real payment gateway or third-party logistics integration. Delivery fees use only explicit farmer flat-fee rules. Recurring RFQs record frequency but do not auto-create future orders. AI output is advisory and must be reviewed. External price verification verifies source provenance, not future prices or universal market conditions.
