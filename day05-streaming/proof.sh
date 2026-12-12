#!/usr/bin/env bash
# Day 5 proof: stream survives a killed job without losing or duplicating events; NiFi back pressure.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d
nn() { docker compose exec -T namenode "$@"; }
until_ok() { for _ in $(seq 60); do "$@" >/dev/null 2>&1 && return 0; sleep 3; done; echo "Timed out: $*" >&2; return 1; }
until_ok nn hdfs dfsadmin -safemode get
sleep 10
nn hdfs dfsadmin -safemode wait
nn hdfs dfs -mkdir -p /akis
nn hdfs dfs -chmod 777 /akis
until_ok docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --create --if-not-exists --topic olaylar --partitions 3
# The ivy volume is created as root; the spark user must be able to write to it.
docker compose exec -T -u root spark chmod 777 /tmp/ivy

./uret.sh 1 1000
./akis.sh start
echo "--- first batch"
until_ok sh -c './akis.sh count | grep -q "total=1000 "'
./akis.sh count

echo "--- kill the job, keep producing, restart"
./akis.sh stop
./uret.sh 1001 2000
./akis.sh start
until_ok sh -c './akis.sh count | grep -q "total=2000 "'
./akis.sh count

echo "--- NiFi back pressure"
until_ok python3 nifi_flow.py status
python3 nifi_flow.py create
python3 nifi_flow.py start-source
sleep 20
python3 nifi_flow.py status
python3 nifi_flow.py start-sink
sleep 15
python3 nifi_flow.py status
