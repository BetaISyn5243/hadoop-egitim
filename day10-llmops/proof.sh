#!/usr/bin/env bash
# Day 10 proof: gate, canary, a bad release caught by fallback, rollback. Needs the day 9 stack.
set -euo pipefail
cd "$(dirname "$0")"
load=../day09-observability/yuk.py
cp ../day09-observability/gateway/conf/routes.json original.json
trap 'cp original.json ../day09-observability/gateway/conf/routes.json; rm -f original.json previous.json' EXIT
echo "--- gate, then canary 20%"; ./kapi.py && ./yayin.py canary 20 && $load 60
echo "--- bad release"; ./yayin.py break; ./kapi.py || echo "(a failing gate would have stopped this release)"; $load 30
echo "--- rollback"; ./yayin.py rollback; $load 20
