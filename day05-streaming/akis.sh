#!/usr/bin/env bash
# Start or stop the streaming job inside the spark container.
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in
  start) docker compose exec -d spark sh -c '/opt/spark/bin/spark-submit --conf spark.jars.ivy=/tmp/ivy \
           --conf spark.hadoop.dfs.replication=1 --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.5.3 \
           /jobs/akis.py > /tmp/akis.log 2>&1' ;;
  stop)  docker compose restart spark >/dev/null ;; # kills the job without a clean shutdown
  count) docker compose exec -T spark /opt/spark/bin/spark-submit /jobs/say.py 2>/dev/null | grep ROWS ;;
  *) echo "usage: $0 start|stop|count" >&2; exit 2 ;;
esac
