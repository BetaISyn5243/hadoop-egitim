#!/usr/bin/env python3
"""Load test: time to first token and throughput at a given concurrency.  ./yuk.py <concurrency> [requests]"""
import json
import statistics
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

URL = "http://localhost:8000/v1/completions"


def one(i):
    body = {"model": "Qwen/Qwen2.5-0.5B-Instruct", "prompt": f"Explain topic number {i} in detail:",
            "max_tokens": 128, "temperature": 0, "stream": True, "ignore_eos": True}
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    start, first, chunks = time.perf_counter(), None, 0
    with urllib.request.urlopen(req, timeout=120) as res:
        for line in res:
            if line.startswith(b"data: {"):
                first = first or time.perf_counter() - start
                chunks += 1
    return first, time.perf_counter() - start, chunks


concurrency = int(sys.argv[1]) if len(sys.argv) > 1 else 1
count = int(sys.argv[2]) if len(sys.argv) > 2 else max(8, concurrency * 2)
start = time.perf_counter()
with ThreadPoolExecutor(concurrency) as pool:
    results = list(pool.map(one, range(count)))
wall = time.perf_counter() - start
ttft = sorted(r[0] for r in results)
print(f"concurrency={concurrency:<3} requests={count:<3} ttft_p50={statistics.median(ttft) * 1000:6.0f} ms  "
      f"request_p50={statistics.median(r[1] for r in results):5.2f} s  tokens/s={sum(r[2] for r in results) / wall:7.0f}")
