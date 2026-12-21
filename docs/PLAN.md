# RemoteHaya — Architecture & Implementation Plan

> **Status:** Approved for Phase 1 implementation (production-grade from day one).
> **Design brief & logo:** `brief.pdf` (14 pages) has been read and reconciled — no major conflicts with the build prompt. `logo.jpeg` (raster JPEG on royal blue background) has been received; note that the small tagline inside the image contains a typo (`"borderless oppourtunities"`). The file is preserved unaltered pending a clean vector `.svg` + light-background variant.

---

## 1. Product Summary

**RemoteHaya** (*"Borderless Opportunities"* — *"Global talent. Direct access. Seamless employment."*) is a mobile-first, curated global talent-discovery marketplace:

- **Employers (Companies):** Free access in MVP. Register, get verified by Admin, search approved public professionals, save named shortlists, request interviews, manage hiring pipelines, and record hiring outcomes.
- **Professionals:** Register, verify email, build a detailed profile (with public/private field labels and autosaved drafts), complete a role-appropriate assessment, pass Admin review, and become discoverable on opt-in.
- **Revenue / Fees (Hard Gate):** A proposed 5% ongoing membership & services fee on qualifying earnings is **not legally validated**. MVP supports versioned terms acknowledgement and pilot fee tracking only (`PAYMENTS_ENABLED=false`, no collection, no payroll, no employer-of-record claims, no stored bank/card data).

---

## 2. Repository & Folder Layout

Per your request to keep separate folders for the website, admin panel, and services inside this central folder, we will use a **pnpm workspaces + Turborepo** monorepo:

```text
RemoteHaya/
├── apps/
│   ├── web/                # Next.js (App Router) — Public site, /talent, /pro & /company portals
│   ├── admin/              # Next.js (App Router) — Dedicated Admin & Support panel (no public SEO)
│   └── api/                # NestJS REST API, OpenAPI spec, Prisma schema/migrations, BullMQ workers
├── packages/
│   ├── shared/             # Zod schemas, state-machine transition tables, enums, types, generated API client
│   ├── ui/                 # Design tokens (Tailwind preset), accessible Radix/shadcn primitives, Lucide icons
│   └── email/              # React Email templates behind MailProvider interface
├── infra/
│   ├── docker/             # Dockerfiles, docker-compose.yml (local dev & VPS prod), Nginx + TLS config
│   └── scripts/            # DB backup, restore verification, seed (visibly fictional dev data only)
├── docs/
│   ├── PLAN.md             # This file
│   ├── DECISIONS.md        # Open decisions, assumptions, defaults, and ADRs
│   ├── SEARCH.md           # Postgres FTS + pg_trgm ranking & filtering logic (Phase 5)
│   ├── brief.pdf           # (Pending) Design brief — source of truth
│   └── logo.svg            # (Pending) Official RemoteHaya logo
├── .github/workflows/      # CI/CD (lint, type-check, unit/integration/e2e/axe tests, build)
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

- **Free / open-source, self-hostable defaults:**
  - Storage: **MinIO** (self-hosted S3-compatible container; swappable to Cloudflare R2 free tier or AWS S3 via env vars)
  - Email: **Nodemailer SMTP** behind `MailProvider` interface (**Mailpit** in local dev; free SMTP tier in prod via env vars)
  - Malware scanning: optional **ClamAV** container behind `FileScanner` interface + strict MIME/magic-byte validation
  - Observability: **Pino** structured JSON logs (PII-redacted) + `/health` & `/health/ready` endpoints (optional Sentry DSN)
  - All shipped features are **production-hardened from day one** (not throwaway MVP stubs).

---

## 3. Technology Stack (Stable Releases Only)

| Layer | Technology |
|---|---|
| Monorepo | pnpm workspaces + Turborepo (pinned versions, committed `pnpm-lock.yaml`) |
| Frontend (`apps/web`, `apps/admin`) | Next.js (App Router), React, TypeScript (`strict: true`), Tailwind CSS, Radix UI / shadcn/ui, Lucide icons, React Hook Form + Zod, TanStack Query (dashboards), self-hosted Inter font |
| Backend (`apps/api`) | NestJS REST API, OpenAPI/Swagger spec → typed client generated in `packages/shared`, Passport/custom session guard, Argon2id password hashing |
| Database & Search | PostgreSQL + Prisma ORM; search via Postgres full-text search (`tsvector`/`tsquery`) + `pg_trgm` trigram similarity |
| Background Jobs | Redis + BullMQ (email delivery, retries, interview reminders, `.ics` generation, CSV/JSON exports) |
| File Storage | S3-compatible private bucket (MinIO for local dev, S3/R2/Spaces in prod) with short-lived signed URLs, MIME/size allow-lists, randomised keys, malware scan hook |
| Email | Provider interface (`MailProvider`) + React Email templates + `EmailLog` persistence |
| Testing | Vitest (unit/component), Supertest (API & negative authz tests), Playwright (E2E core journey + responsive checks at 360 / 768 / 1440 px), `@axe-core/playwright` (WCAG 2.2 AA) |
| Deployment | Docker Compose on Linux VPS behind Nginx with TLS; GitHub Actions CI/CD |

---

## 4. Security, Auth & Authorisation Architecture

### 4.1 Roles & Access Control
Every API endpoint enforces **both role-based and record-level authorisation** (server-side guards + Prisma scoped queries). Hiding UI controls is never relied upon for security.

| Role | Access Scope |
|---|---|
| `VISITOR` | Public pages, explicitly allow-listed public talent previews (no email, phone, address, compensation, or documents), register, sign in |
| `PROFESSIONAL` | Own profile & revisions, assessments, availability, visibility, interview responses, own employment/membership/fee records, own support cases |
| `EMPLOYER` | Own company profile & verification docs. **Only after `VERIFIED`:** talent search, shortlists, interview requests, pipeline, hiring outcomes |
| `SUPPORT` | **Only assigned support cases** and the minimal related records required to resolve them |
| `ADMIN` | Reviews, employer verification, categories/roles/skills, assessments, interviews, employment records, fee rules/ledger (2-person approval for fee adjustments), reports, audit log, permissions |

### 4.2 Security Controls
- **Passwords & Sessions:** Argon2id hashing, `httpOnly` + `Secure` + `SameSite=Lax` rotating session cookies backed by Postgres `Session` records (instant revocation), CSRF protection (origin check + double-submit token for mutations).
- **Staff MFA:** TOTP MFA required for `ADMIN` and `SUPPORT` accounts before accessing `apps/admin` endpoints.
- **Rate Limiting & Validation:** Endpoint-specific rate limits (auth, password reset, contact, reports, search); strict Zod/DTO validation on every input; strict CORS; CSP and security headers via Helmet/Nginx; output sanitisation.
- **File Uploads:** Allow-listed MIME types & size limits, randomised object keys, private bucket only, short-lived signed URLs, malware scanning interface before marking files usable. Identity/verification documents accessible only to authorised reviewers with logged access (`AuditLog`) and configurable retention/deletion.
- **Data Exposure:** Public endpoints return explicit allow-listed projection DTOs only. Private fields (`email`, `phone`, `address`, `verificationDocs`, unapproved drafts, compensation) are stripped by default.
- **Append-Only Governance:** `AuditLog`, `FeeLedgerEntry`, `InterviewEvent`, and `TermsAcceptance` are append-only. Sensitive actions require a mandatory `reason`. Fee adjustments require a **second Admin approver** (`requestedById !== approvedById`).
- **Privacy & Compliance:** Data export & account deletion request workflows; cookie consent banner gating any non-essential cookies; legal pages shipped clearly labelled as **Draft for lawyer review**.

---

## 5. Server-Side State Machines

Implemented in `packages/shared` as typed transition tables and enforced in `apps/api` inside database transactions. Every transition validates the current state, checks role + reason requirements, updates state, and writes an immutable history/audit record.

1. **Profile:** `DRAFT` → `SUBMITTED` → `CHANGES_REQUESTED` | `APPROVED` | `DECLINED` | `SUSPENDED`
   - `CHANGES_REQUESTED`, `DECLINED`, and `SUSPENDED` require a `reason`.
   - Material edits to an `APPROVED` profile create a `ProfileRevision` (`PENDING_REVIEW`); the last approved version remains live until an Admin approves the revision.
   - Public directory & sitemap include only `status === 'APPROVED' && isPublic === true`.
2. **Employer:** `PENDING` → `VERIFIED` | `REJECTED` | `RESTRICTED`
   - Search actions and interview requests require `VERIFIED`.
3. **Assessment:** `NOT_STARTED` → `IN_PROGRESS` → `SUBMITTED` → `PASSED` | `NEEDS_IMPROVEMENT`
   - Human-reviewed by Admin in MVP (per-role builder supporting multiple choice, short answer, and file/link tasks).
4. **Interview:** `PENDING` → `ACCEPTED` | `DECLINED` | `RESCHEDULE_REQUESTED` | `CANCELLED` | `COMPLETED` | `NO_SHOW`
   - On `ACCEPTED`, server checks slot overlap to prevent double-booking.
   - Stores UTC timestamp + IANA timezone for each party; displays each party's local zone with explicit label and handles DST correctly.
   - Sends `.ics` attachment + configurable reminder jobs.
   - After `COMPLETED`, employer records next stage or `NOT_PROCEEDING`.
5. **Pipeline:** `DISCOVERED` → `SHORTLISTED` → `INTERVIEW` → `OFFER` → `HIRED` | `NOT_PROCEEDING`
6. **Payment (schema only):** `PENDING` → `PROCESSING` → `PAID` | `FAILED` | `REVERSED` | `UNDER_REVIEW` (gated behind `PAYMENTS_ENABLED=false`).

---

## 6. Database Schema (Minimum Entities)

All primary keys are UUIDs. Timestamps are UTC (`timestamptz`). Money is stored strictly as integer minor units (`BigInt`/`Int`) + ISO 4217 currency code (`currency CHAR(3)`).

| Domain | Models |
|---|---|
| Identity & Access | `User` (role, email, verifiedAt, mfaSecret, status), `Session` (rotating token hash, expiry, IP/UA metadata) |
| Professional Profile | `ProfessionalProfile` (slug, status, isPublic, indexOptIn, approvedSnapshot, visibility flags), `ProfileRevision` (material edits awaiting review), `Availability` (status, hours/week, timezone, workingHours) |
| Taxonomy & Credentials | `Category` (6 launch categories + slug/order), `Role`, `ProfileRole` (isPrimary, backedBySkill/Assessment), `Skill`, `ProfileSkill`, `Experience`, `PortfolioItem`, `Credential` (type, verificationStatus: `VERIFIED` \| `SELF_DECLARED`), `Language` (code, proficiency) |
| Assessments & Reviews | `Assessment` (per-role form schema JSON), `AssessmentSubmission` (answers, file refs, status, reviewer notes), `Review` (Admin decision, reason, snapshot diff) |
| Employer & Hiring | `EmployerAccount` (company details, verification status), `VerificationDocument` (private S3 key, access logged), `Shortlist`, `ShortlistItem`, `InterviewRequest` (UTC start/end, proposer/recipient IANA TZ, duration, format, status), `InterviewEvent` (append-only history), `PipelineEntry`, `EmploymentRecord` (start/end, outcome; member remains listed after end) |
| Legal & Pilot Fees | `MembershipTermsVersion` (immutable once published), `TermsAcceptance` (immutable, user + version + timestamp + IP), `FeeRule` (versioned admin config; no hardcoded constants; `isActive=false` until approved), `FeeLedgerEntry` (append-only, requires dual approval for adjustments), `Statement` (basis, rate, fee, deductions, net, downloadable) |
| Comms & Operations | `Notification` (in-app), `EmailLog` (queued/sent/failed/providerId), `SupportCase` (assignedToId for Support scoping), `Report` (profile/user abuse reports), `AuditLog` (append-only), `FeatureFlag` (e.g. `PAYMENTS_ENABLED=false`) |

**Indexes:** GIN index on `ProfessionalProfile` search vector (`tsvector`), GIN trigram indexes (`pg_trgm`) on role/title/skills, composite B-tree indexes on `(status, isPublic, categoryId, updatedAt)`, `(country, timezone)`, `(employerId, status)`, and interview UTC time ranges for conflict detection.

---

## 7. Route Map

### Public (`apps/web`)
- `/` — Homepage in exact brief order (Nav, Hero, CTAs, Search, Value Strip, 6 Categories, How It Works, Featured Approved Profiles [hidden when empty], Two Paths, Why RemoteHaya, FAQ Preview, Final CTA, Footer)
- `/talent` — Find Global Professionals (FTS + combinable URL-synced filters, chips, Clear All, same-currency/period comp filter, sort, pagination, mobile filter drawer)
- `/talent/[slug]` — Public profile preview / full profile for verified employers + Report Profile
- `/categories/[slug]` — 6 SEO category landing pages (`customer-support`, `virtual-assistance`, `design`, `technology`, `finance`, `marketing`)
- `/how-it-works`, `/for-professionals`, `/for-companies`, `/about`, `/help`, `/contact`, `/report`
- `/sign-in`, `/join`, `/join/professional`, `/join/company`, `/verify-email`, `/forgot-password`, `/reset-password`
- `/legal/{terms,privacy,cookies,membership-terms,employer-acceptable-use,marketplace-standards,disputes}` (all marked *Draft for lawyer review*)
- `/styleguide` (development only — design tokens & UI component showcase)

### Professional Portal (`apps/web`, `/pro/*`, `noindex`)
- `/pro` (overview), `/pro/profile`, `/pro/skills-roles`, `/pro/assessment`, `/pro/visibility`, `/pro/interviews`, `/pro/employment`, `/pro/membership`, `/pro/payments` (terms & pilot tracking only), `/pro/availability`, `/pro/support`, `/pro/settings`

### Employer Portal (`apps/web`, `/company/*`, `noindex`)
- `/company` (overview), `/company/profile`, `/company/talent`, `/company/saved`, `/company/interviews`, `/company/calendar`, `/company/pipeline`, `/company/hires`, `/company/payments` (feature-flagged off), `/company/support`, `/company/settings`

### Admin & Support Panel (`apps/admin`, `noindex`, MFA required)
- `/` (overview), `/professionals`, `/reviews`, `/assessments`, `/employers`, `/verification`, `/categories`, `/interviews`, `/employment`, `/fees`, `/reconciliation` (feature-flagged off), `/support`, `/reports`, `/audit`, `/permissions`

---

## 8. Design System Tokens

- **Primary Blue:** `#1456B8` (actions, links, headings)
- **Accent Yellow:** `#F2C400` (small accents, active indicators — **never** used for text or essential icons on white; navy `#17345C` on yellow is allowed)
- **Navy:** `#17345C` (strong text, headings, footer)
- **Surfaces:** White (`#FFFFFF`) and light cool grey (e.g. `#F5F7FA`, `#EEF2F6` borders)
- **Typography:** Self-hosted `Inter`, 4/8 px spacing scale, restrained shadows, zero heavy gradients/patterns/glassmorphism
- **Icons:** Lucide only, used sparingly for clarity
- **Logo:** Supplied `/docs/logo.svg` only (unchanged proportions/colours with clear space) — placeholder wordmark until supplied
- **Avatars:** Consented real portraits only; otherwise accessible initials avatars
- **Accessibility:** WCAG 2.2 AA, keyboard navigation, visible focus rings, proper labels, reduced motion support, status never conveyed by colour alone

---

## 9. Phased Delivery Plan

| Phase | Scope | Exit Criteria |
|---|---|---|
| **1** | Plan & Decisions (this step), monorepo scaffold, CI pipeline, Prisma schema & initial migration, design tokens, shared UI components, `/styleguide` | Lint, type-check, tests, build pass; `/styleguide` checked at 360/768/1440 px |
| **2** | Auth (Argon2id, rotating sessions, CSRF, email verification, password reset), staff MFA, RBAC + record-level guards, append-only `AuditLog`, rate limiting | Auth + negative authz Supertest suite green |
| **3** | Public pages, 6 category pages, legal drafts (marked draft), cookie consent, SEO metadata/sitemap/robots | Lighthouse 90+ checks, responsive & axe clean |
| **4** | Professional onboarding (autosaved drafts, Public/Private labels, sensitive-field reasons, Preview as employer), profile revisions, assessment builder & submissions, Admin review queue | E2E onboarding → submit → admin approve works |
| **5** | `/talent` directory, Postgres FTS + `pg_trgm` search, combinable URL filters, `/docs/SEARCH.md`, public `/talent/[slug]`, dynamic sitemap updates | Unapproved/hidden profiles excluded from API, UI, sitemap |
| **6** | Employer onboarding, private verification doc uploads, Admin verification queue, named shortlists | Unverified employer blocked from search/interview APIs |
| **7** | Interview requests, UTC + IANA TZ/DST handling, double-booking guard, `.ics` + BullMQ reminders, pipeline, employment records, notifications | DST & overlap tests green; emails logged |
| **8** | Full Pro/Company/Admin/Support dashboards, support cases (scoped), abuse reports, versioned terms acceptance, pilot fee tracking + dual-approval adjustments + statements (`PAYMENTS_ENABLED=false`) | Audit & dual-approval tests green; no live payment paths |
| **9** | Security audit, axe/WCAG 2.2 AA, Core Web Vitals/Lighthouse, full Playwright journey, Docker Compose + Nginx TLS prod config, backup/restore test, handover docs | All Definition of Done checks pass |

---

## 10. Key Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Missing `/docs/brief.pdf` & `/docs/logo.svg` | Copy, branding, or specific requirements could conflict with prompt | Pause before Phase 1 coding until supplied or explicitly confirmed to proceed from prompt alone |
| Legal / regulatory status of 5% fee | High legal exposure if marketed or collected improperly | Hard gate `PAYMENTS_ENABLED=false`, no hardcoded fee constants, lawyer-review banners on all legal drafts, never claim employer-of-record |
| Private data leakage via public API or search | High privacy & trust risk | Explicit allow-listed DTO projections, negative Supertest authz tests on every sensitive endpoint, immediate exclusion of hidden/suspended profiles |
| Cross-timezone / DST scheduling bugs | Missed interviews & poor UX | Store UTC + IANA TZ, use `Luxon`/`date-fns-tz` with unit tests across DST transitions, server-side overlap checks |
| Identity doc security | Sensitive PII exposure | Private bucket, randomised keys, malware scan hook, reviewer-only signed URLs with mandatory `AuditLog` entry |
| Scope creep (AI matching, video/calendar, payouts) | Delivery delay | Strictly out of scope; documented in `DECISIONS.md` and gated by feature flags |

---

## 11. Definition of Done

Before final sign-off:
- Playwright E2E verifies: professional registers → completes assessment → approved & listed → verified employer finds them → requests interview → professional responds → employer records hiring outcome.
- Employer free access and dual registration paths are unmistakable.
- Unapproved/private profiles never appear in HTML, API, or sitemap.
- Negative API tests confirm private data cannot be accessed cross-user or by unverified employers.
- Multi-role profiles and combinable filters work on mobile (360 px), tablet (768 px), and desktop (1440 px).
- Accept, decline, and reschedule handle timezones & DST correctly.
- `PAYMENTS_ENABLED=false`; no active payment/payout collection; terms are versioned.
- Zero critical axe accessibility violations; tested across current Chrome, Safari, Firefox, Edge, Android, and iOS viewport sizes.
