#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
npm run lint
npm run build
export COPYFILE_DISABLE=1
tar -czf "${1:?Pass an output archive path}" package.json package-lock.json \
  frontend/package.json frontend/dist backend/package.json backend/sql backend/src \
  judge/package.json judge/src judge/sandbox problems deploy/aws
