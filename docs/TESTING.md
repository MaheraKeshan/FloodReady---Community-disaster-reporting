# FloodReady — Testing Strategy and Acceptance Checklist

## 1. Current test status

Verified in the development environment:

- Eight HTTP-level server tests and nine source-level server tests passed with Node's built-in test runner.
- HTTP coverage includes standardized errors, malformed/oversized bodies, blocked origins, readiness, field validation, database availability, and admin access control.
- All three client tests passed.
- Server JavaScript syntax checks passed.
- Strict client TypeScript checking passed when run directly.
- The Vite production bundle completed successfully.

Not verified in this environment:

- Database-backed API integration tests against a live disposable MongoDB database.
- Browser end-to-end tests, accessibility automation, performance, or deployed security testing.

The standard `npm run build` command currently fails in TypeScript project-reference build mode with `TS6310` for `tsconfig.node.json`; direct strict type checking and the Vite build both pass. Do not present HTTP tests without a live database as full database integration or penetration testing.

## 2. Commands

Run after installing dependencies and configuring MongoDB:

```bash
npm install
npm test
npm run build
npm audit
npm audit --omit=dev
```

Use a separate disposable test database for integration tests. Never run destructive tests against the production database.

## 3. Functional acceptance catalogue

| ID     | Scenario                                 | Expected result                                                               | Priority |
| ------ | ---------------------------------------- | ----------------------------------------------------------------------------- | -------- |
| FR-001 | Open public homepage                     | Map, report list, safety note and official-source link render                 | P0       |
| FR-002 | API unavailable, demo mode enabled       | Clearly labelled fictional sample records render; no claim of live conditions | P0       |
| FR-003 | API unavailable, demo mode disabled      | Helpful error state appears; no fictional records are presented               | P0       |
| FR-004 | Filter reports by text                   | Matching title, district or location appears; unrelated reports disappear     | P1       |
| FR-005 | Submit incident with missing title       | Browser and API reject submission                                             | P0       |
| FR-006 | Submit incident without map pin          | Frontend blocks submit and asks for an approximate location                   | P0       |
| FR-007 | Submit valid incident                    | API returns 201 and record is saved as `pending_review`                       | P0       |
| FR-008 | Submit out-of-range coordinates          | API returns 400 and does not save the item                                    | P0       |
| FR-009 | Submit oversized description             | API returns 400 and no item is saved                                          | P0       |
| FR-010 | Open incident detail                     | Source, status, location label and timestamp render                           | P0       |
| FR-011 | Submit relief request                    | Request is saved as `pending_review` and not shown in public relief list      | P0       |
| FR-012 | Anonymous user calls admin list          | API returns 401                                                               | P0       |
| FR-013 | Admin login with wrong credentials       | Generic 401 response; no token issued                                         | P0       |
| FR-014 | Admin login with valid credentials       | HttpOnly admin cookie is set and session endpoint succeeds                    | P0       |
| FR-015 | Disallowed origin calls API from browser | Request is refused by origin allowlist                                        | P0       |
| FR-016 | Admin verifies incident                  | Status changes; actor, previous/new state, and timestamp appear in history    | P0       |
| FR-017 | Admin rejects incident                   | Public routes no longer disclose it; audit record is retained                 | P0       |
| FR-018 | Admin approves a relief request          | Request becomes `open` and appears on public relief page                      | P0       |
| FR-019 | Admin marks assistance fulfilled         | Status updates; no unsupported claim of external delivery is made             | P1       |
| FR-020 | Resize to 320 px wide                    | No horizontal page overflow; form/buttons remain usable                       | P0       |
| FR-021 | Keyboard-only navigation                 | Interactive controls can be reached and activated with visible focus          | P1       |
| FR-022 | Turn on reduced motion                   | Nonessential transitions are minimized                                        | P2       |

## 4. Security test catalogue

1. **Input validation:** unknown JSON fields, wrong field types, control characters, malformed IDs, invalid enums, very long values, and invalid coordinates are rejected safely.
2. **Injection:** submit MongoDB-operator-shaped JSON and regex-special characters in search; verify they cannot alter query structure or produce expensive unescaped regular expressions.
3. **Authorization:** call each `/api/admin/*` endpoint with no cookie, expired cookie, malformed cookie, and valid cookie. Only the valid administrator should access protected routes.
4. **CSRF/origin:** try admin state-changing endpoints with missing and disallowed `Origin`; verify the origin guard rejects them. Test the exact deployment domain and cookie policy before production.
5. **Rate limits:** verify the report and login endpoints return 429 after the configured thresholds. Production multi-instance environments require shared rate-limit storage and trusted proxy configuration.
6. **Cookie checks:** in production confirm `HttpOnly`, `Secure`, `SameSite=Strict`, limited cookie path, and 8-hour expiry. Verify logout clears the cookie.
7. **Error disclosure:** trigger database failures and malformed IDs; verify responses contain safe messages and never expose stack traces, secret values, connection strings, or submitted message contents.
8. **Demo-data safety:** seed records must carry `isDemo=true`, include `DEMO ONLY` descriptions, and be deleted/omitted from production.
9. **Origin and headers:** inspect responses for Helmet headers and confirm unapproved browser origins receive 403.
10. **Dependency posture:** commit generated `package-lock.json`, run `npm audit`, resolve confirmed advisories, and review changes before running automatic fixes.

## 5. Browser and responsive testing

Test latest Chromium-based browser and Firefox; test a WebKit/Safari-like environment if available. At minimum check widths 320, 360, 390, 768, 1024, and 1440 pixels. Verify map usability, text wrapping, menu behavior, tables in mobile admin view, validation messages, keyboard focus, and link targets.

## 6. Release gate

Do not call this production-ready until P0 functional/security checks pass against a test database, the frontend production build completes, an end-to-end test covers submit → review → public status update, secrets are configured securely, deployment headers/cookies are tested, and backup/restore is demonstrated.
