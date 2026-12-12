#!/usr/bin/env bash
# Day 8 proof: the model answers from the GPU; throughput grows with concurrency.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d
echo "Waiting for the model (the first run downloads it)..."
for _ in $(seq 120); do curl -sf localhost:8000/health >/dev/null && break; sleep 5; done
curl -sf localhost:8000/v1/models | grep -o '"id":"[^"]*"' | head -1
./yuk.py 1 >/dev/null # warm up
for c in 1 8 32; do ./yuk.py $c; done
nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv,noheader
curl -s localhost:8000/metrics | grep -E '^vllm:(num_requests_running|num_requests_waiting|gpu_cache_usage_perc|generation_tokens_total)' | sed 's/{.*}//'
