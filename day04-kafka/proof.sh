#!/usr/bin/env bash
# Day 4 proof: replicated topic, keyed producer, consumer group, lag back to zero.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d --build
kt() { docker compose exec -T kafka-1 /opt/kafka/bin/"$@"; }
for _ in $(seq 40); do kt kafka-topics.sh --bootstrap-server kafka-1:9092 --list >/dev/null 2>&1 && break; sleep 3; done
kt kafka-topics.sh --bootstrap-server kafka-1:9092 --create --if-not-exists --topic siparisler --partitions 3 --replication-factor 3
kt kafka-topics.sh --bootstrap-server kafka-1:9092 --describe --topic siparisler
docker compose exec -T app python producer.py 3000
docker compose exec -d app python consumer.py
echo "--- Waiting for the consumer to catch up"
lag() { kt kafka-consumer-groups.sh --bootstrap-server kafka-1:9092 --describe --group faturalama 2>/dev/null; }
for _ in $(seq 40); do
  [ "$(lag | awk '$1=="faturalama" {s+=$6; n++} END {if (n==3) print s}')" = 0 ] && break
  sleep 3
done
lag
