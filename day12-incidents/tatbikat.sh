#!/usr/bin/env bash
# Incident drill on the day 9 stack.  ./tatbikat.sh basla [1-4] | cevap | bitir
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lab="$here/../day09-observability"
routes="$lab/gateway/conf/routes.json"
state="$here/.drill"
dc() { (cd "$lab" && docker compose "$@"); }
case "${1:-}" in
  basla)
    [ -f "$state" ] && { echo "A drill is already running: ./tatbikat.sh bitir" >&2; exit 1; }
    n=${2:-$((RANDOM % 4 + 1))}
    cp "$routes" "$state.routes"
    case "$n" in
      1) dc stop model-a >/dev/null 2>&1 ;;
      2) dc stop model-b >/dev/null 2>&1 ;;
      3) python3 -c 'import re,sys; p=sys.argv[1]; s=open(p).read(); open(p,"w").write(re.sub(r"(\"stable\":\s*\{[^}]*\"model\":\s*\")[^\"]*", r"\g<1>smollm2:999m", s))' "$routes" ;;
      4) dc stop gateway >/dev/null 2>&1 ;;
      *) echo "1-4" >&2; exit 2 ;;
    esac
    echo "$n" > "$state"
    echo "Incident started. Diagnose it with Grafana, Prometheus, logs and ./yuk.py." ;;
  cevap)
    case "$(cat "$state")" in
      1) echo "model-a (stable) is stopped. Users are served by the fallback." ;;
      2) echo "model-b (fallback) is stopped. Users see nothing yet: there is no safety net." ;;
      3) echo "Bad release: stable points at a model that does not exist." ;;
      4) echo "The gateway is down: full outage." ;;
    esac ;;
  bitir)
    cp "$state.routes" "$routes"
    dc up -d >/dev/null 2>&1
    rm -f "$state" "$state.routes"
    echo "Restored." ;;
  *) echo "usage: $0 basla [1-4] | cevap | bitir" >&2; exit 2 ;;
esac
