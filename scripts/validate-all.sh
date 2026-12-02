#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
status=0
for d in content/*/*/; do
  [ -f "$d/kursus.json" ] || continue
  echo "== $d"
  python3 scripts/kursus.py validate "$d" --katex || status=1
done
exit $status
