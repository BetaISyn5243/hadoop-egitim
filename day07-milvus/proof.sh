#!/usr/bin/env bash
# Day 7 proof: recall and latency for the same data in Milvus and pgvector.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d --build
for _ in $(seq 60); do
  docker compose exec -T app python -c 'from pymilvus import MilvusClient; MilvusClient("http://milvus:19530")' >/dev/null 2>&1 &&
    docker compose exec -T pg pg_isready -U postgres >/dev/null 2>&1 && break
  sleep 5
done
docker compose exec -T app python bench.py
