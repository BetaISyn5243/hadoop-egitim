"""Slow consumer in group 'faturalama': commits after processing (at-least-once)."""
import signal
import socket
import time
from confluent_kafka import Consumer

running = True


def stop(*_):
    global running
    running = False


signal.signal(signal.SIGTERM, stop)
signal.signal(signal.SIGINT, stop)
name = socket.gethostname()
consumer = Consumer({"bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092", "group.id": "faturalama",
                     "auto.offset.reset": "earliest", "enable.auto.commit": False, "session.timeout.ms": 6000})


def show(_, partitions):
    print(f"{name} partitions={sorted(p.partition for p in partitions)}", flush=True)


consumer.subscribe(["siparisler"], on_assign=show)
done = 0
while running:
    msg = consumer.poll(1.0)
    if msg is None or msg.error():
        continue
    time.sleep(0.005)  # pretend to work
    consumer.commit(msg)
    done += 1
    if done % 500 == 0:
        print(f"{name} processed={done}", flush=True)
consumer.close()
