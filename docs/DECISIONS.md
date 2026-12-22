# RemoteHaya — Decisions Log & Open Questions

> **Status:** Phase 1 approved — production-grade defaults active (free/open-source infrastructure).
> Rule: Never invent business, legal, or pricing rules. Every open business/legal decision below has a safe, configurable default until explicitly confirmed by the client.

---

## 1. Open Business, Legal & Product Decisions (From Prompt §15)

| # | Decision | Temporary Safe Default | Status | Notes / Config Location |
|---|---|---|---|---|
| D-01 | **Launch countries** | Configurable allow-list (`ALLOWED_COUNTRIES` env / DB config); production registration closed until confirmed | Open — confirm | Dev seed allows a small sample list for testing only |
| D-02 | **Scope of "free" employer access** | No employer charges anywhere in the platform | Open — confirm | Zero billing UI or employer fee rules |
| D-03 | **5% fee trigger, base, and collection method** | Pilot tracking **off** by default; no active fee rule; no collection. UI displays `"Not yet active"`. The `$1,000 / $50 / $950` example appears only when explicitly labelled `"Illustrative"` | Open — confirm (needs legal validation) | `FeeRule` table (versioned admin config), never hardcoded |
| D-04 | **Member status between jobs** | Remains listed in directory (if approved & public); availability is member-controlled | Open — confirm | When `EmploymentRecord` ends, member updates `Availability` |
| D-05 | **Visibility options** | Private by default until the member explicitly opts in to public visibility & search indexing | Open — confirm | `isPublic=false`, `indexOptIn=false` default |
| D-06 | **Legal employer** | RemoteHaya is **not** the employer, employer of record, or payroll agent | Open — confirm (needs legal review) | Enforced across copy, onboarding, and legal drafts |
| D-07 | **Payment provider & funds handling** | None (`PaymentProvider` interface only, no live implementation) | Open — confirm | `PAYMENTS_ENABLED=false` |
| D-08 | **Disputes, cancellation, refunds** | Manual `SupportCase` workflow only | Open — confirm | No automated refunds or dispute arbitration |
| D-09 | **Public visitor preview fields** | Explicit allow-listed approved fields only (initials/consented photo, name/display name, primary role, country/time zone, experience, key skills, languages, availability, summary). **No compensation, email, phone, address, or documents** | Open — confirm | Enforced in API projection DTOs |

---

## 2. Technical & Workspace Decisions

| # | Decision | Proposed Default | Status | Rationale |
|---|---|---|---|---|
| T-01 | **Website & Admin Panel folder layout** | Separate Next.js apps inside the monorepo: `apps/web` (public site + `/pro` + `/company`), `apps/admin` (Admin & Support panel), `apps/api` (NestJS API), `packages/shared`, `packages/ui`, `packages/email` | **Confirmed** | Approved ("do which will better"). Isolates staff auth/MFA/CSP and prevents accidental SEO indexing |
| T-02 | **Assessment format & review** | Admin builds per-role forms with multiple choice, short answer, and file/link tasks; human-reviewed | **Confirmed** | Approved default pending future client feedback |
| T-03 | **Brief PDF & Logo** | `brief.pdf` (14 pages) read & reconciled — no conflicts. Minor note: brief says `Virtual Assistant` (homepage) and `Virtual Assistance` (SEO §17); we use `Virtual Assistance` (`/categories/virtual-assistance`). `logo.jpeg` received on solid royal blue background with a visible typo in the tagline (`"borderless oppourtunities"`). Preserved unaltered; flag to client for corrected vector `.svg` + transparent/light-bg variant | **Reconciled** (typo flagged) | Brief is source of truth; logo proportions/colours preserved unaltered |
| T-04 | **Password hashing & sessions** | Argon2id + DB-backed `httpOnly` `Secure` rotating session cookies (no stateless JWT-only auth) | **Confirmed** | Allows immediate session revocation and satisfies production security requirements |
| T-05 | **Email, storage & malware scanner (free/OSS)** | Nodemailer SMTP behind `MailProvider` (Mailpit dev), MinIO S3-compatible private bucket (swappable to R2/S3 via env), strict MIME/magic-byte check + optional ClamAV container behind `FileScanner` | **Confirmed** | Zero licensing cost, self-hostable in Docker Compose, swappable via env vars |
| T-06 | **Database & Search engine** | **MySQL** (Hostinger Managed MySQL compatible) with `utf8mb4_unicode_ci` case-insensitive search | **Updated for Hostinger** | Switched from PostgreSQL + `pg_trgm` per owner request to deploy on Hostinger Managed Node.js + MySQL hosting |
| T-07 | **Demo seed data** | Strictly dev-only script with visibly fictional names/companies (e.g. `*.example.com`) and zero real testimonials/counts/logos | **Confirmed** | Satisfies Working Rule 4 |
| T-08 | **Legal documents** | All `/legal/*` pages ship with a prominent banner: *"Draft — for lawyer review only, not legal advice."* | **Confirmed** | Satisfies §11 |
| T-09 | **Production quality bar** | Every feature shipped — even small/minimal ones — is built to production quality (strict validation, authz, error states, tests, WCAG 2.2 AA, security headers) | **Confirmed** | User confirmed: treat as production even with minimal features |

---

## 3. Out of Scope (Confirmed Excluded for MVP)

- Recommendation engine / AI talent matching
- Automated assessment grading at scale
- Advanced analytics dashboards
- Multi-user company/employer accounts
- Deep calendar (Google/Outlook OAuth) or video conferencing integrations (Zoom/Meet)
- Payroll, tax withholding, or employer-of-record workflows
- Automated cross-border fee collection or payouts

---

## 4. Questions to Answer Before Phase 1 Coding Starts

1. **Brief & Logo:** Can you add `/docs/brief.pdf` and `/docs/logo.svg` to the `docs/` folder, or should we proceed from the Production Build Prompt alone for now?
2. **Folder Structure (`T-01`):** Does the separate `apps/web` + `apps/admin` + `apps/api` layout match what you want for your individual website and admin panel folders (or should Admin live inside `apps/web` at `/admin`)?
3. **Launch Countries (`D-01`):** Which countries should be enabled at launch (or should we keep registration gated behind a configurable allow-list)?
4. **Assessments (`T-02`):** Do you confirm per-role forms with multiple choice, short answer, and file/link tasks reviewed by a human?
5. **Public Previews (`D-09`):** Confirm that visitors see approved public fields without compensation (compensation visible only to verified employers, or private)?
6. **Email & Storage Providers (later phases):** Which transactional email provider (e.g. Resend, Postmark, SES) and S3-compatible bucket (e.g. AWS S3, Cloudflare R2, DigitalOcean Spaces) do you plan to use in staging/production?
