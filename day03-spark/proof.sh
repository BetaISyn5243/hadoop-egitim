#!/usr/bin/env bash
# Day 3 proof: a Spark job on two workers writes Parquet to HDFS.
set -euo pipefail
cd "$(dirname "$0")"
# HDFS first: the history server needs its log directory at startup.
docker compose up -d namenode datanode
nn() { docker compose exec -T namenode "$@"; }
for _ in $(seq 60); do
  nn hdfs dfsadmin -report 2>/dev/null | grep -q 'Live datanodes (2)' && break
  sleep 3
done
nn hdfs dfsadmin -safemode wait
nn hdfs dfs -mkdir -p /spark-logs /spark-out
nn hdfs dfs -chmod 777 /spark-logs /spark-out
docker compose up -d
sleep 10
docker compose exec -T spark-master /opt/spark/bin/spark-submit /jobs/satis.py
echo "--- Output on HDFS"
nn hdfs dfs -ls /spark-out/city_revenue
