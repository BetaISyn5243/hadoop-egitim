#!/usr/bin/env bash
# Day 2 proof: one set of files in HDFS, queried by both Hive and Trino.
set -euo pipefail
cd "$(dirname "$0")"
# HDFS first: HiveServer2 fails at startup if its directories are not writable yet.
docker compose up -d namenode datanode
nn() { docker compose exec -T namenode "$@"; }
hive_sql() { docker compose exec -T hiveserver2 beeline -u jdbc:hive2://localhost:10000 --silent=true "$@"; }
trino_sql() { docker compose exec -T trino trino --execute "$1"; }
wait_for() { for _ in $(seq 60); do "$@" >/dev/null 2>&1 && return 0; sleep 5; done; echo "Timed out: $*" >&2; return 1; }

wait_for sh -c "docker compose exec -T namenode hdfs dfsadmin -report | grep -q 'Live datanodes (2)'"
nn hdfs dfsadmin -safemode wait
# Lab only: HDFS has no authentication here, so open the two directories to every user.
# The last three are the paths the Hive image is configured with; they resolve on HDFS.
nn hdfs dfs -mkdir -p /veri/satislar /user/hive /tmp /opt/hive/scratch_dir /opt/hive/install_dir /opt/hive/data/warehouse
nn hdfs dfs -chmod -R 777 /veri /user /tmp /opt
docker compose up -d
docker compose cp satislar.csv namenode:/tmp/satislar.csv
nn hdfs dfs -put -f /tmp/satislar.csv /veri/satislar/

wait_for hive_sql -e 'show databases'
docker compose cp tables.sql hiveserver2:/tmp/tables.sql
hive_sql -f /tmp/tables.sql

QUERY='SELECT sehir, sum(adet * fiyat) AS ciro FROM satislar_orc GROUP BY sehir ORDER BY ciro DESC'
echo "--- Hive";  hive_sql -e "$QUERY"
wait_for trino_sql 'SELECT 1'
sleep 5
echo "--- Trino"; trino_sql "$(echo "$QUERY" | sed 's/satislar_orc/hive.default.satislar_orc/')"
echo "--- Partitions on HDFS"; nn hdfs dfs -ls /opt/hive/data/warehouse/satislar_orc
