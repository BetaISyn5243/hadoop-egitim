#!/usr/bin/env bash
# Day 1 proof: store a file in HDFS, run a YARN job on it, read the result.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d
nn() { docker compose exec -T namenode "$@"; }

echo "Waiting for two DataNodes..."
for _ in $(seq 60); do
  nn hdfs dfsadmin -report 2>/dev/null | grep -q 'Live datanodes (2)' && break
  sleep 3
done
nn hdfs dfsadmin -report | grep 'Live datanodes (2)'
nn hdfs dfsadmin -safemode wait

nn hdfs dfs -rm -r -f /lab >/dev/null
nn hdfs dfs -mkdir -p /lab/in
nn hdfs dfs -put /opt/hadoop/etc/hadoop/core-site.xml /opt/hadoop/etc/hadoop/hdfs-site.xml /lab/in
nn hdfs fsck /lab/in -files -blocks | grep -E 'Status|replication'
nn yarn jar /opt/hadoop/share/hadoop/mapreduce/hadoop-mapreduce-examples-3.3.6.jar wordcount /lab/in /lab/out
nn hdfs dfs -cat '/lab/out/part-r-*' | sort -k2 -rn | head -5
nn yarn application -list -appStates FINISHED
