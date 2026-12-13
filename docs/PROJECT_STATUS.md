# FloodReady implementation status

## Current scaffold milestone

This repository is the first runnable implementation scaffold aligned to the Figma design direction. It includes responsive React routes for the public community map, incident submission, incident detail, community relief requests, and a private moderator workspace; an Express API; Mongoose models; baseline validation and security middleware; and explicit demo records.

## Implemented in this starter

- Public incident list/detail and incident-submission API routes.
- Leaflet map with OpenStreetMap tile attribution.
- Incident moderation status workflow (pending review, verified, resolved, expired, rejected).
- Relief-request submission and moderation status API.
- Admin login against active MongoDB admin accounts with bcrypt hashes, signed HttpOnly cookie, fixed algorithm, issuer/audience, expiry, and origin guard for admin mutations. Login and protected routes fail closed when MongoDB is unavailable; there is no public admin registration.
- CORS allowlist, Helmet, JSON body limits, input schemas, contact/report/login rate limits, non-disclosing error messages, and no public admin registration.
- Standardized API error responses include error codes, readable messages, and request IDs; validation responses include field-level details.
- `/api/health` reports API liveness, while `/api/ready` reports MongoDB readiness. Database-dependent endpoints fail with a safe `503` response when the database is unavailable.
- Automated server coverage includes source-level tests and ten HTTP-level tests for API errors, readiness, validation, database availability, and admin access control.
- Demo-mode warning and explicitly fictional seeded records.
- Optional incident-photo uploads (up to three JPEG, PNG, or WebP images, 5 MB each), decoded/re-encoded and stored in MongoDB GridFS.
- Moderator-only photo review through authenticated endpoints; public reports never expose photo URLs or bytes.
- English, Sinhala, and Tamil public interface translations.
- Automatic report expiry: reports get an `expiresAt` (default 48 h, `INCIDENT_EXPIRY_HOURS`) that restarts when a moderator verifies them. A sweep every `EXPIRY_SWEEP_MINUTES` (default 5) marks overdue pending/verified reports `expired` with a `system:expiry` audit entry, and public endpoints report overdue reports as `expired` immediately, even between sweeps. Demo records never auto-expire.

## Not yet implemented / required before production

1. Malware scanning/quarantine and a user-facing evidence deletion/retention workflow before public deployment. Video uploads are not supported.
2. Persistent shared rate-limit store for multi-instance deployment; configure trusted proxies only for the actual platform.
3. CSRF/security review under the actual deployment topology. Admin mutations validate `Origin`; verify this with frontend/backend hosts and cookie behavior before production.
4. Database-backed API integration and browser E2E tests, including real MongoDB/GridFS behavior; current HTTP tests exercise the API without a live database.
5. Real official alert integration. `/api/sources` returns links, not a live feed; obtain permission and validate published data schemas before integrating.
6. Offline submission drafts, conflict-aware syncing, notifications, and duplicate detection.
7. Apply production rate-limit storage, logs/metrics monitoring, GridFS backup/restore drill, privacy/retention policy, and lawful data-protection review.

## Local setup

1. Install Node.js 22.12+ and MongoDB locally or create a MongoDB Atlas database.
2. Set `MONGODB_URI`, `ADMIN_EMAIL`, a bcrypt `ADMIN_PASSWORD_HASH` and an `ADMIN_SESSION_SECRET` of at least 32 random characters in `server/.env`.
3. Generate a password hash: `npm run admin:hash --workspace server -- "use-a-strong-password-here"` and copy the output into `ADMIN_PASSWORD_HASH`.
4. With MongoDB running, add the configured account to the database: `npm run admin:seed --workspace server`. Change `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` and repeat to add another administrator account.
5. Copy `client/.env.example` to `client/.env`.
6. Run `npm install`, then `npm run seed` to add fictional sample records, then `npm run dev`.
7. Open `http://localhost:5173`; administrator sign-in is at `/admin`.

Demo reports are illustrative and must never be represented as active conditions. Set `VITE_DEMO_MODE=false` and avoid seeding demo items in a production deployment.
