# FloodReady — Community Disaster Response

FloodReady is a Sri Lanka-focused community reporting and relief-coordination project. This first MERN scaffold translates the design into a responsive web application and REST API. It is a portfolio/MVP project, not an official warning service and not a rescue-dispatch system.

## Stack

- React + TypeScript + Vite
- React Router, Leaflet / React Leaflet, OpenStreetMap tiles
- Public interface available in English, Sinhala and Tamil; the selected language is saved in the browser
- Node.js + Express
- MongoDB + Mongoose
- Zod request validation, Helmet, CORS allowlist, bcrypt, signed HttpOnly admin cookie, rate limiting

## Quick start

Requirements: Node.js 22.12+, npm, MongoDB locally or a MongoDB Atlas URI.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
# Configure MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET in server/.env
npm install
npm run admin:hash --workspace server -- "a-strong-password-at-least-12-chars"
# Copy the printed bcrypt hash into ADMIN_PASSWORD_HASH in server/.env
npm run admin:seed --workspace server
npm run seed
npm run dev
```

Open `http://localhost:5173`. API health endpoint: `http://localhost:5000/api/health`. Admin route: `http://localhost:5173/admin`.

## Environment variables

**Server** (`server/.env`): `NODE_ENV`, `PORT`, `MONGODB_URI`, `CLIENT_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` (minimum 32 random characters), `COOKIE_NAME`, and optionally `DMC_URL`. `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` are used only by the explicit `admin:seed` command; the API authenticates against MongoDB and has no public administrator registration.

**Client** (`client/.env`): `VITE_API_BASE_URL`, `VITE_DEMO_MODE`. Never put secrets in `VITE_*` variables. Demo mode is intended for local UI previews; sample records are fictional and must not be presented as live reports.

## Product flows

1. Explore community reports on the map and filter by report text/status.
2. Submit an incident, optionally attaching up to three JPEG, PNG, or WebP photos. The API validates and re-encodes photos, stores them privately, and saves the report as `pending_review`.
3. Open incident details to check source, timestamp and review status.
4. Submit a community assistance request; it stays private from the public list until reviewed.
5. Sign into `/admin` to review private report photos, verify, expire, resolve or reject incident reports, and coordinate relief requests.

## Important limitations

- Incident evidence photos are private in MongoDB GridFS and can only be listed or viewed through authenticated administrator endpoints. Public report responses never include photo URLs. Uploads accept up to 3 JPEG, PNG, or WebP images at 5 MB each; images are decoded, resized, re-encoded as JPEG, and stripped of metadata. Concurrent incident submissions are capped to bound memory use.
- Configure MongoDB storage, backups, and retention rules for evidence before deployment. Virus scanning/quarantine and a user-facing evidence deletion policy are not included in this MVP.
- `/api/sources` returns official links only. It is not a live warning feed and has no government integration or endorsement.
- The map uses OpenStreetMap tiles; respect tile-use policy and attribution and configure a compliant provider before substantial public traffic.
- Demo data are fictional. They are explicitly marked as sample-only and must not be confused with real observations.
- Full production readiness requires integration/E2E tests, dependency audit and lockfile, persistent rate-limit storage where multiple replicas exist, privacy/retention policies, backup/restore tests, alerting/monitoring, and a security review of the deployed cookie/origin setup.

## API routes

Public:

- `GET /api/health`
- `GET /api/ready` (returns `503` when MongoDB is unavailable)
- `GET /api/sources`
- `GET /api/incidents?district=Gampaha&status=verified`
- `GET /api/incidents/:id`
- `POST /api/incidents`
- `GET /api/relief`
- `POST /api/relief`

Administrator (authenticated HttpOnly cookie):

- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/me`
- `GET /api/admin/stats`
- `GET /api/admin/incidents`
- `GET /api/admin/incidents/:id/evidence` (private evidence metadata)
- `GET /api/admin/incidents/:id/evidence/:fileId` (private photo bytes)
- `PATCH /api/admin/incidents/:id/status`
- `DELETE /api/admin/incidents/:id` (soft rejection, audit history kept)
- `GET /api/admin/relief`
- `PATCH /api/admin/relief/:id/status`

Administrator access is limited to accounts explicitly inserted or updated in MongoDB using `npm run admin:seed --workspace server`. The command takes its email and bcrypt password hash from the server environment; change those values and repeat the command to add another account. Admin login and protected admin endpoints return `503` while MongoDB is unavailable.

## Testing

```bash
npm test
npm run build
npm run format:check
npm run check
npm audit
npm audit --omit=dev
```

API errors include an error code, readable message, and request ID (also returned in the `X-Request-ID` header). Validation failures can include field-level details. The server suite includes source-level checks and HTTP tests for error responses, readiness, validation, and admin access; database-backed integration tests against a disposable MongoDB and browser E2E coverage are still needed before release. See [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md) for the implementation checklist.

Use `npm run format` to apply the shared Prettier configuration before submitting changes.

## Safety and data integrity

Community submissions remain `pending_review` until a moderator reviews them. A status of `verified` means reviewed by a FloodReady moderator, **not** officially verified by a government agency. Use official channels for warnings or emergency assistance. No rescue service is dispatched by this app.
