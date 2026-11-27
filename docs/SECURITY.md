# Security and Philippine privacy checklist

## Implemented controls

- [x] bcrypt password hashes with cost 12; no plaintext password fields.
- [x] Random 256-bit session and one-time tokens; SHA-256 token hashes at rest; HttpOnly, SameSite=Lax cookies, Secure in production.
- [x] Server-side role and record-ownership checks, including receipts and private documents.
- [x] Zod validation, bounded strings, output escaping in generated receipts, safe React text rendering.
- [x] Same-origin checks on browser mutations and per-process login/registration/upload/AI/checkout rate limits.
- [x] UUID identifiers, foreign keys, unique constraints, soft deletion for listings, transactions for inventory/order state.
- [x] MIME allowlist, 5 MB limit, file-signature checks, generated storage keys and private verification documents.
- [x] Suspended-user sessions revoked; generic login/recovery responses reduce account enumeration.
- [x] Audit logs for verification, account, order, listing, price, resource and document operations.
- [x] Security headers: nosniff, strict referrer policy, restricted browser permissions, and configurable frame protection for standalone deployments.
- [x] Demo identities, prices and transaction states labelled; no simulated online payment or verification.

## Before a real Iloilo pilot

- [ ] Appoint a Personal Information Controller and publish a RA 10173 privacy notice with purpose, retention, rights and contact details.
- [ ] Record consent/lawful basis where required, collect only documents necessary for verification, and define secure deletion schedules.
- [ ] Put managed PostgreSQL in a private network, use TLS, least-privilege database credentials, encryption at rest, backups and restore drills.
- [ ] Require durable encrypted S3 storage, bucket public access blocked, short-lived access patterns, malware scanning and provider retention policy.
- [ ] Configure transactional email and do not return verification/recovery URLs in production responses.
- [ ] Replace the in-memory limiter with Redis/edge limiting and add abuse monitoring, CAPTCHA only where justified.
- [ ] Set `ENABLE_FRAME_PROTECTION=true` for standalone production, or deploy a scoped CSP `frame-ancestors` policy if embedding is intentionally required.
- [ ] Add Content Security Policy with the final image/tile/provider hosts and review third-party scripts.
- [ ] Add signed payment webhooks, idempotency keys, amount reconciliation and gateway-specific CSRF/state validation before enabling online payments.
- [ ] Run authorization tests using IDs from another farmer/buyer, concurrent checkout tests, file-upload fuzzing and dependency scanning.
- [ ] Establish incident response, breach notification and data-subject request procedures under RA 10173 and NPC guidance.
- [ ] Test shared Android device sign-out and avoid exposing personal phone/address data on public profiles.
- [ ] Review OSM tile usage, image licenses, accessibility contrast, keyboard flows and low-bandwidth behavior.

No software checklist alone establishes legal compliance. Obtain qualified Philippine privacy/legal review before collecting real identification documents.
