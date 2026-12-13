# FloodReady — Architecture and API Design

**Status:** Initial MVP scaffold. This is a portfolio implementation and is not an official emergency-warning service.

## 1. System overview

```mermaid
flowchart TD
    U[Community resident] --> W[React + TypeScript PWA]
    M[Moderator] --> W
    W -->|HTTPS / JSON| A[Express REST API]
    A --> V[Zod validation + rate limits]
    V --> I[Incident service / Mongoose]
    V --> R[Relief request service / Mongoose]
    I --> DB[(MongoDB)]
    R --> DB
    A --> S[Static authoritative-source links]
    W --> T[OpenStreetMap-compatible tile provider]
```

### Frontend

- React + TypeScript + Vite.
- React Router public routes: `/`, `/report`, `/reports/:id`, `/relief`, `/relief/new`.
- Moderator route: `/admin`.
- Leaflet / React Leaflet for map rendering and approximate map-point selection.
- Axios for API requests with `withCredentials` for the admin cookie.
- CSS design tokens align to the Figma color direction: forest green, signal teal, warm off-white, amber, and coral.

### Backend

- Node.js + Express 5.
- Mongoose models and MongoDB storage.
- Zod validation for public report submission, relief requests, login, and moderation status updates.
- Helmet headers, CORS origin allowlist, JSON body-size limit, cookie parsing, login/report rate limiters, and protected administrator routes.

## 2. Workflow: community incident report

1. A resident opens `/report`, completes the required text fields, and may attach up to three JPEG, PNG, or WebP photos (maximum 5 MB each).
2. The resident selects an approximate point on the map. The frontend rounds coordinates to three decimal places before submitting to reduce precision.
3. `POST /api/incidents` validates all fields, bounds-checks Sri Lankan latitude/longitude, rate-limits submissions, decodes and re-encodes accepted photos as metadata-free JPEG, stores photos in MongoDB GridFS, and saves the report with `status=pending_review`.
4. `GET /api/incidents` displays non-rejected items with their status and timestamp.
5. An authenticated administrator lists and views private photos through `/api/admin/incidents/:id/evidence` and `/api/admin/incidents/:id/evidence/:fileId`, then changes the report status through `PATCH /api/admin/incidents/:id/status`.
6. The public UI displays the new status only. Photo metadata and bytes are never included in public incident responses, including after a report is verified. `verified` means reviewed by a FloodReady moderator; it does not mean a government agency has endorsed the report.

## 3. Workflow: relief request

1. A person submits a request using `/relief/new`.
2. `POST /api/relief` validates the payload and saves it as `pending_review`.
3. The request is not shown in the public relief list until a moderator approves it.
4. Authorized administrators move it through `open`, `coordinating`, `fulfilled`, or `rejected`.
5. Public wording avoids promising delivery; platform status records coordination state only.

## 4. API reference

### Public routes

| Method | Path                 | Purpose                                                           |
| ------ | -------------------- | ----------------------------------------------------------------- |
| GET    | `/api/health`        | API liveness, independent of database readiness                   |
| GET    | `/api/ready`         | Readiness; returns `503` when MongoDB is disconnected             |
| GET    | `/api/sources`       | Authoritative-source links (not a live alert feed)                |
| GET    | `/api/incidents`     | Public incident reports; optional `status` and `district` filters |
| GET    | `/api/incidents/:id` | Public report details; rejected reports are hidden                |
| POST   | `/api/incidents`     | Create an incident in `pending_review`                            |
| GET    | `/api/relief`        | Approved open/coordinating relief requests                        |
| POST   | `/api/relief`        | Submit a request for review                                       |

### Administrator routes

All administrator routes except login/logout require a valid signed HttpOnly cookie and an available MongoDB connection. Login also requires MongoDB to be connected and an active account created through the private seed command; there is no public registration route.

| Method | Path                                        | Purpose                                                                 |
| ------ | ------------------------------------------- | ----------------------------------------------------------------------- |
| POST   | `/api/admin/login`                          | Verify an active MongoDB administrator account and bcrypt password hash |
| POST   | `/api/admin/logout`                         | Clear the administrator cookie                                          |
| GET    | `/api/admin/me`                             | Return current administrator identity                                   |
| GET    | `/api/admin/stats`                          | Aggregate review counts                                                 |
| GET    | `/api/admin/incidents`                      | Return moderation incident list                                         |
| PATCH  | `/api/admin/incidents/:id/status`           | Update status and append audit history                                  |
| GET    | `/api/admin/incidents/:id/evidence`         | List private photo identifiers and upload timestamps                    |
| GET    | `/api/admin/incidents/:id/evidence/:fileId` | Stream a private normalized photo to an authenticated moderator         |
| DELETE | `/api/admin/incidents/:id`                  | Soft-reject/hide item and keep history                                  |
| GET    | `/api/admin/relief`                         | Return relief requests for moderation                                   |
| PATCH  | `/api/admin/relief/:id/status`              | Update request status and append history                                |

### Typical incident submission

```json
{
  "title": "Road flooding near bridge",
  "description": "Water is covering part of the road near a public bridge.",
  "category": "road_flooding",
  "district": "Gampaha",
  "locationLabel": "Near the public bridge",
  "latitude": 7.092,
  "longitude": 80.0
}
```

Success: HTTP `201 Created`; item is marked `pending_review`. Rejected validation: HTTP `400` with a safe, field-oriented message. Coordinates are constrained to an approximate Sri Lankan bounding range, which is a coarse validation guard, not a geocoding guarantee.

### API errors

Error responses include `error` and `code` identifiers, a readable `message`, and a per-request `requestId`. The same request ID is returned in the `X-Request-ID` response header. Validation errors may include a `details` array with field paths and messages. Malformed JSON, oversized bodies, blocked origins, and database unavailability use safe error messages without returning internal exception details.

## 5. Data model overview

### Incident

- `title`, `description`, `category`, `status`
- `district`, `locationLabel`
- `location`: GeoJSON `Point` using `[longitude, latitude]`, with a `2dsphere` index
- `lastVerifiedAt`, `evidence[]` (private GridFS file id and upload timestamp), `isDemo`, `createdAt`, `updatedAt`
- `moderationHistory[]`: actor, previous status, new status, note, timestamp

Status lifecycle: `pending_review → verified | rejected | expired | resolved`. Moderators may return an item to `pending_review` where additional review is needed.

### ReliefRequest

- `title`, `description`, `needType`, `district`, `locationLabel`, optional `quantity`
- `priority`, `status`, `isDemo`, timestamps
- `moderationHistory[]`

New requests always begin in `pending_review`.

## 6. Design and delivery references

- [FloodReady Figma file](https://www.figma.com/design/qUNbAOM67u3WpgYz50B4EN)
- Design pages: `01 — Design System`, `02 — Wireframes`, and `03 — High-Fidelity UI`.
- The Figma file contains editable text and vector/shape layers. Prototype connectors were not added because the Figma Starter MCP usage limit was reached; React navigation is implemented in this code scaffold instead.
