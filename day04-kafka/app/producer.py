"""Send orders keyed by city. Same key -> same partition, so order is kept per city."""
import sys
from confluent_kafka import Producer

count = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
cities = ["istanbul", "ankara", "izmir", "bursa", "konya", "adana"]
failed = []


def delivered(err, msg):
    if err:
        failed.append(err)


# acks=all: a write is confirmed only when every in-sync replica has it.
producer = Producer({"bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092",
                     "acks": "all", "message.timeout.ms": 10000})
for i in range(count):
    producer.produce("siparisler", key=cities[i % len(cities)], value=f"siparis-{i}", on_delivery=delivered)
    producer.poll(0)
producer.flush()
print(f"sent={count - len(failed)} failed={len(failed)}" + (f" error={failed[0].name()}" if failed else ""))
