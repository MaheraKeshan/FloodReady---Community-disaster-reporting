# FloodReady — Security Baseline and Production Hardening

## Controls included in the scaffold

- Helmet response headers and removal of the `X-Powered-By` header.
- Allowlisted client origins with disallowed `Origin` requests rejected.
- Express JSON body limit of 20 KB and URL-encoded limit of 10 KB.
- Zod schema validation and explicit enums/length/range limits on submission endpoints.
- Report-submission and administrator-login rate limiting.
- Administrator-only routes protected by a signed cookie token with fixed HS256 algorithm, issuer/audience checks, and an 8-hour expiry.
- `HttpOnly`, `SameSite=Strict`, production `Secure`, and restricted `/api/admin` cookie path.
- MongoDB-backed administrator accounts with bcrypt password hashes, explicit environment-backed seeding, and no public admin-registration endpoint. Login and protected admin routes fail closed while MongoDB is unavailable.
- Generic client errors and limited server logging; Mongoose validation and `2dsphere` incident location index.
- Demo data explicitly marked as illustrative/non-live.
- Evidence uploads accept at most three JPEG, PNG, or WebP files at 5 MB each, enforce a 20-megapixel decode limit, re-encode to JPEG (removing EXIF metadata), and store files in MongoDB GridFS rather than a public static directory.
- Incident submissions are rate-limited and globally concurrency-capped before multipart parsing to bound in-memory upload pressure.
- Evidence metadata and image bytes are available only through authenticated administrator endpoints. Public report responses contain no evidence IDs or URLs, even after verification.

## Required before a public deployment

1. **Dependency reproducibility:** run `npm install` in a networked environment, commit `package-lock.json`, then use `npm ci` in CI/deployments. Run `npm audit` and review exact installed versions. The current environment timed out during package install, so no full dependency audit was completed here.
2. **Production origins/cookies:** deploy frontend and API on the same site (e.g., subdomains under a common registrable domain) so `SameSite=Strict` cookie behavior is predictable. If cross-site cookies are required, redesign CSRF protection rather than casually changing SameSite.
3. **Trusted proxy and rate limiting:** configure proxy trust to match the actual platform; never blindly trust every proxy. Add a shared store (such as Redis) if the service has multiple instances.
4. **Database permissions:** use a least-privilege database user, restrict IP/network access, TLS, encrypted backups, and tested restore procedure.
5. **Administrator operations:** create or update an administrator using `npm run admin:seed --workspace server` after configuring `ADMIN_EMAIL` and a bcrypt `ADMIN_PASSWORD_HASH`; rotate long random secrets, monitor login failures, consider MFA, use a password manager, and document admin onboarding/recovery without exposing secrets.
6. **Content abuse:** add stronger spam prevention (honeypot/CAPTCHA or proof-of-work if justified), repeat-submission detection, moderation queue limits and reporting tools.
7. **Evidence lifecycle:** set and publish retention/deletion rules, verify GridFS backup/restore and access controls, and consider malware scanning/quarantine before production. Re-encoding reduces risk from source files but does not replace broader abuse monitoring or operational policies.
8. **Privacy:** publish a short privacy notice, minimize location precision, define data-retention/deletion rules, prevent public exposure of names/contact details, and obtain legal review for Sri Lanka's applicable data-protection requirements before collecting real personal data.
9. **Live warning feeds:** not implemented. `/api/sources` contains external links only. Integrate official data only after confirming permission, schema, source update cadence and attribution; show original issue timestamps and stale-feed warnings.
10. **Monitoring:** add structured logs, alerting for API errors/rate-limit spikes, uptime monitoring, database backup monitoring, dependency scanning in CI, and an incident response runbook.

## Safety rule

A `verified` record means reviewed by a FloodReady platform moderator, not a government-certified warning. The platform does not dispatch emergency responders. Always direct users to authoritative channels for emergency instructions.
