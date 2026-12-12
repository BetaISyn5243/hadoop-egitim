#!/usr/bin/env bash
# Day 9 proof: metrics flow to Prometheus and an alert fires when a model server dies.
set -euo pipefail
cd "$(dirname "$0")"
# model-a first: two servers initialising the same empty volume at once crashes one of them.
docker compose up -d model-a
for _ in $(seq 40); do docker compose exec -T model-a ollama list >/dev/null 2>&1 && break; sleep 3; done
docker compose up -d --build
for _ in $(seq 40); do docker compose exec -T model-a ollama list >/dev/null 2>&1 && break; sleep 3; done
docker compose exec -T model-a ollama pull smollm2:135m >/dev/null 2>&1
docker compose exec -T model-a ollama pull qwen2.5:0.5b >/dev/null 2>&1
for _ in $(seq 30); do curl -sf localhost:8090/metrics >/dev/null && break; sleep 2; done
echo "--- healthy"; ./yuk.py 30
echo "--- model-a stopped: fallback answers, alert fires"
docker compose stop model-a >/dev/null
end=$((SECONDS + 45)); while [ $SECONDS -lt $end ]; do ./yuk.py 5; sleep 3; done | tail -1
curl -s localhost:9095/api/v1/alerts | python3 -c 'import json,sys; print([(a["labels"]["alertname"], a["labels"].get("route"), a["state"]) for a in json.load(sys.stdin)["data"]["alerts"]])'
docker compose start model-a >/dev/null; sleep 5
echo "--- recovered"; ./yuk.py 10
