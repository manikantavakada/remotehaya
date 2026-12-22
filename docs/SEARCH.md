# RemoteHaya Search & Ranking Specification

RemoteHaya uses **MySQL (`utf8mb4_unicode_ci`)** indexed case-insensitive queries (switched from PostgreSQL `pg_trgm` for Hostinger managed Node.js + MySQL hosting).

## 1. Eligibility Gate (Non-Negotiable)

A profile can **only** appear in public `/talent` results, public `/talent/[slug]`, and `sitemap.xml` when **both** conditions are true:
- `status === 'APPROVED'`
- `isPublic === true`

Hidden, draft, submitted, declined, or suspended profiles are excluded immediately at the database query layer.

## 2. Explicit Public Field Allow-List

Public search projections return only:
- `slug`, `displayName`, `headline`, `summary`
- `country`, `timezone`, `yearsExperience`
- `primaryCategory` (`slug`, `name`)
- `roles` (`name`, `isPrimary`, `backedByAssessment`)
- `skills` (`name`, `yearsUsed`)
- `languages` (`name`, `proficiency`)
- `availability` (`status`, `hoursPerWeek`, `timezone`, `workingHours`)

Never exposed in public API responses: `email`, `phonePrivate`, `addressPrivate`, `avatarObjectKey` (without consent), `verificationDocuments`, unapproved revisions, or compensation (unless explicitly opted in for verified employers).

## 3. Filters & Compensation Rule

All filters combine with logical `AND` and persist in the URL query string:
- `q` — keyword match across `displayName`, `headline`, `summary`, role names, and skills
- `category` — category slug
- `skills` — comma-separated skill slugs
- `experienceMin` / `experienceMax` — years of experience range
- `country` — ISO-3166 alpha-2 country code
- `timezone` — IANA timezone prefix/exact match
- `availability` — member-controlled availability enum
- `compMinMinor` / `compMaxMinor` — **strictly requires both `compCurrency` and `compPeriod`** so comparisons only ever occur within identical currency and pay period.

## 4. Sort & Ranking Logic

- `sort=relevance` (default): orders exact/prefix title & skill matches first, followed by recently updated approved profiles (`updatedAt DESC`).
- `sort=updated`: orders strictly by `updatedAt DESC`.

## 5. Pagination

Default page size is `12` (max `48`). Results include `total`, `page`, `limit`, and `totalPages`.
