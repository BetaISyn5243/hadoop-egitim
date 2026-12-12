#!/usr/bin/env bash
# Day 12 proof: every drill produces its symptom and "bitir" restores a healthy system.
set -euo pipefail
cd "$(dirname "$0")"
../day09-observability/proof.sh >/dev/null
for n in 1 2 3 4; do
  ./tatbikat.sh basla $n >/dev/null
  sleep 3
  echo "drill $n: $(../day09-observability/yuk.py 4)"
  ./tatbikat.sh cevap
  ./tatbikat.sh bitir >/dev/null
  sleep 5
done
echo "after: $(../day09-observability/yuk.py 4)"
