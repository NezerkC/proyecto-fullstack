#!/usr/bin/env bash
# Idempotent, non-destructive database schema synchronization helper for Proxmox CT100.
# Applies Oracle DDL/PLSQL (01_pkg_sonido_vivo.sql) and MongoDB validator/indexes (init-sonido-vivo.js)
# against the running CT100 containers without wiping existing sales or resetting product stock.
#
# Usage (from CT100 inside repository root):
#   MONGO_ROOT_USER=admin MONGO_ROOT_PASS=... ./deploy/sync-server-dbs.sh

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORACLE_CONTAINER="${ORACLE_CONTAINER:-oracle-23ai-sonidovivo}"
MONGO_CONTAINER="${MONGO_CONTAINER:-mongodb-sonidovivo}"
ORACLE_SCRIPT="${REPO_ROOT}/backend/scripts/oracle/01_pkg_sonido_vivo.sql"
MONGO_INIT_SCRIPT="${REPO_ROOT}/backend/scripts/mongo/init-sonido-vivo.js"

if [[ ! -f "${ORACLE_SCRIPT}" ]]; then
  echo "ERROR: Missing Oracle script at ${ORACLE_SCRIPT}" >&2
  exit 1
fi

if [[ ! -f "${MONGO_INIT_SCRIPT}" ]]; then
  echo "ERROR: Missing MongoDB init script at ${MONGO_INIT_SCRIPT}" >&2
  exit 1
fi

echo "[1/2] Applying idempotent Oracle DDL/PLSQL to ${ORACLE_CONTAINER}..."
docker exec -i "${ORACLE_CONTAINER}" sqlplus -S / as sysdba < "${ORACLE_SCRIPT}"

echo "[2/2] Applying idempotent MongoDB validator and indexes to ${MONGO_CONTAINER} (mongo 4.4 CLI)..."
MONGO_ARGS=(--quiet --authenticationDatabase admin)
if [[ -n "${MONGO_ROOT_USER:-}" && -n "${MONGO_ROOT_PASS:-}" ]]; then
  MONGO_ARGS+=(-u "${MONGO_ROOT_USER}" -p "${MONGO_ROOT_PASS}")
fi

docker exec -i "${MONGO_CONTAINER}" mongo "${MONGO_ARGS[@]}" < "${MONGO_INIT_SCRIPT}"

echo "Database schema synchronization completed without destructive changes."
