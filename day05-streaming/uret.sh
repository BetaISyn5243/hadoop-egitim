#!/usr/bin/env bash
# Send numbered events: ./uret.sh <first> <last>
cd "$(dirname "$0")"
seq "$1" "$2" | sed 's/^/olay-/' | docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server kafka:9092 --topic olaylar
