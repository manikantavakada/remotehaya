#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup script (free, self-hosted)
# Usage: DATABASE_URL=... BACKUP_DIR=/backups ./infra/scripts/backup-db.sh

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/remotehaya-${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"
pg_dump "${DATABASE_URL}" --no-owner --no-privileges | gzip > "${OUT_FILE}"
echo "Backup created: ${OUT_FILE}"
