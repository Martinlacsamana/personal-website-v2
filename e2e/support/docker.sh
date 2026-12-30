#!/usr/bin/env bash
# Runs Playwright inside the same pinned image CI uses, so captures match.
# Usage: npm run test:docker -- [playwright args]
#        UPDATE_BASELINE=1 npm run test:docker -- e2e/home
set -euo pipefail

IMAGE="mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

exec docker run --rm --init --ipc=host \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp -e CI -e UPDATE_BASELINE -e E2E_SKIP_BUILD -e NEXT_TELEMETRY_DISABLED=1 \
  -v "$ROOT":/work -w /work \
  "$IMAGE" npx playwright test "$@"
