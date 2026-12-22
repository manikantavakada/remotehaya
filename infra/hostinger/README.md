# Hostinger deployment

Deploy the monorepo root as a Node.js website using Node 22 and pnpm.

Hostinger build settings:

- Application type: `other`
- Root directory: `.`
- Build script: `build:hostinger`
- Output directory: `dist`
- Entry file: `server.cjs` inside the published output (`dist/server.cjs` relative to source)

The runtime serves the public website at `/`, NestJS at `/api/v1` and `/health`,
and the admin console at `/admin`. All three services run in one process and
share the managed HTTP listener. During initialization, requests receive HTTP 503
with a Retry-After header. A startup failure stops the runtime so the hosting
process manager can restart the application.

Set environment variables through hPanel before building. `SITE_URL`, `API_URL`,
`NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL` use the website's HTTPS origin.
`ADMIN_URL` and `NEXT_PUBLIC_ADMIN_URL` use that origin plus `/admin`.
Set `ADMIN_BASE_PATH=/admin`, `CORS_ORIGINS` to the HTTPS origin,
`COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, `NODE_ENV=production`, and
`PAYMENTS_ENABLED=false`. Generate independent strong session and CSRF secrets.
Configure `DATABASE_URL` with the dedicated Hostinger MySQL database and
`127.0.0.1:3306` as its server. Set SMTP variables when outgoing email is ready.
Set `NPM_CONFIG_NODE_LINKER=hoisted` as well: Hostinger's upload tool excludes
`.npmrc`, so this environment setting preserves the flat dependency layout on
the build server. It avoids dependency resolution failures when publishing.

The build generates Prisma, applies non-destructive schema synchronization,
builds each service, and packages the runtime dependencies. Schema changes that
require data loss fail the deployment for manual migration. It does not run the
development seed or create accounts. Configure an initial administrator separately.

For local packaging without changing a database:

```sh
SKIP_DB_SYNC=true pnpm build:hostinger
PORT=3000 node dist/server.cjs
```

Rebuild after changing any `NEXT_PUBLIC_*` values. Keep credentials in hPanel or
ignored local environment files, never in deployment source or Git.
