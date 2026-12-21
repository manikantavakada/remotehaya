# RemoteHaya

> **Borderless Opportunities** — *Global talent. Direct access. Seamless employment.*

A production-grade, mobile-first global talent-discovery marketplace built as a **pnpm + Turborepo** monorepo with free, self-hostable open-source infrastructure.

## Folder Structure

| Path | Description |
|---|---|
| `apps/web` | Next.js (App Router) — Public website, `/talent`, `/pro` & `/company` portals |
| `apps/admin` | Next.js (App Router) — Dedicated Admin & Support console (`noindex`, MFA-gated) |
| `apps/api` | NestJS REST API, OpenAPI spec, Prisma ORM (PostgreSQL + `pg_trgm`), BullMQ workers |
| `packages/shared` | Shared Zod schemas, server-side state-machine transition tables, enums & types |
| `packages/ui` | Design tokens (`#1456B8`, `#F2C400`, `#17345C`), accessible UI primitives (Radix + Tailwind) |
| `packages/email` | React Email templates & `MailProvider` interface |
| `infra/docker` | Docker Compose stack (PostgreSQL, Redis, MinIO S3-compatible storage, Mailpit) |
| `docs` | `PLAN.md`, `DECISIONS.md`, `brief.pdf`, `logo.jpeg` |

## Local Development

### Prerequisites
- Node.js `>= 22.0.0`
- pnpm `>= 10.0.0`
- Docker & Docker Compose (for PostgreSQL, Redis, MinIO, Mailpit)

### Setup
```bash
cp .env.example .env
pnpm install
docker compose -f infra/docker/docker-compose.yml up -d
pnpm db:generate
pnpm db:migrate
pnpm db:seed   # Dev-only visibly fictional sample data
pnpm dev
```

| Service | URL |
|---|---|
| Public Website (`apps/web`) | http://localhost:3000 |
| Design System Styleguide (dev only) | http://localhost:3000/styleguide |
| Admin Panel (`apps/admin`) | http://localhost:3001 |
| REST API (`apps/api`) | http://localhost:4000 |
| OpenAPI Docs (dev only) | http://localhost:4000/docs |
| Mailpit Inbox | http://localhost:8025 |
| MinIO Console | http://localhost:9001 |

## Verification Commands
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Important Governance Notice
- **`PAYMENTS_ENABLED=false` by default.** No payment collection, payroll, payouts, or employer-of-record claims are active.
- RemoteHaya is **not** the legal employer, employer of record, or payroll agent.
- All `/legal/*` pages ship clearly marked as **drafts for lawyer review**.
- See [docs/PLAN.md](docs/PLAN.md) and [docs/DECISIONS.md](docs/DECISIONS.md) for architecture and open decisions.
