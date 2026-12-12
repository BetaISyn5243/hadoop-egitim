#!/usr/bin/env python3
"""Send requests to the gateway and summarise who answered: ./yuk.py [count]"""
import json
import sys
import urllib.request
from collections import Counter

results = Counter()
for i in range(int(sys.argv[1]) if len(sys.argv) > 1 else 20):
    req = urllib.request.Request("http://localhost:8090/ask", headers={"Content-Type": "application/json"},
                                 data=json.dumps({"prompt": f"Say hello number {i}."}).encode())
    try:
        with urllib.request.urlopen(req, timeout=90) as res:
            results[json.load(res)["route"]] += 1
    except OSError:
        results["failed"] += 1
print(" ".join(f"{k}={v}" for k, v in sorted(results.items())))
