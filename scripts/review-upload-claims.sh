#!/usr/bin/env bash
# Read-only report first. For a completed job left locked by a crash,
# stop all writers, then pass --release and that report's digest.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# -gt 0 ]]; then
  [[ $# -eq 2 && "$1" == --release && "$2" =~ ^[a-f0-9]{64}$ ]] || exit 2
  running="$(docker compose ps --status running -q backend)"
  if [[ -n "$running" ]]; then
    echo 'The backend is running. Drain all upload writers before releasing claims.' >&2
    exit 1
  fi
fi
docker compose run --rm --no-deps --pull never -T backend node scripts/review-upload-claims.mjs "$@"
