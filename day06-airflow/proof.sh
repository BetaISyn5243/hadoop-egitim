#!/usr/bin/env bash
# Day 6 proof: a task fails once, is retried, and three past days are backfilled.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p data && chmod 777 data
docker compose up -d
af() { docker compose exec -T airflow airflow "$@"; }
for _ in $(seq 60); do af dags list 2>/dev/null | grep -q dokuman_hatti && break; sleep 5; done
af dags unpause dokuman_hatti
af dags backfill dokuman_hatti -s 2026-12-01 -e 2026-12-03 --reset-dagruns -y
echo "--- Runs"
af dags list-runs -d dokuman_hatti
echo "--- Output"
ls data
echo "--- Retries in the logs"
docker compose exec -T airflow sh -c 'grep -rl "gecici hata" /opt/airflow/logs/dag_id=dokuman_hatti | head -5'
