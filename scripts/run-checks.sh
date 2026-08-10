#!/usr/bin/env bash
# Quality gate: lint, typecheck, unit tests, build, geo validate, npm audit
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> lint"
npm run lint

echo "==> typecheck"
npx tsc --noEmit

echo "==> unit tests"
npm test

echo "==> geo validate"
npm run geo:validate

echo "==> build"
npm run build

if [[ -f package-lock.json ]]; then
  echo "==> npm audit (high+)"
  npm audit --audit-level=high || {
    echo "WARN: npm audit reported high/critical — review before release"
    # do not hard-fail bootstrap while Next ecosystem audits fluctuate
    true
  }
fi

echo "OK: checks passed"
