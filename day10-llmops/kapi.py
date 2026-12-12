#!/usr/bin/env python3
"""Release gate: ask the canary's model server directly; exit 1 if any answer fails or is too slow."""
import json
import subprocess
import sys
import time
from pathlib import Path

LAB = Path(__file__).resolve().parent.parent / "day09-observability"
canary = json.loads((LAB / "gateway/conf/routes.json").read_text())["canary"]
failed, slowest = 0, 0.0
for i in range(5):
    start = time.perf_counter()
    try:
        # stdin must be closed: "ollama run" otherwise waits for more input.
        run = subprocess.run(["docker", "compose", "exec", "-T", canary["server"], "ollama", "run", canary["model"],
                              f"Say the number {i}."], cwd=LAB, capture_output=True, text=True, timeout=60,
                             stdin=subprocess.DEVNULL)
        failed += run.returncode != 0 or not run.stdout.strip()
    except subprocess.TimeoutExpired:
        failed += 1
    slowest = max(slowest, time.perf_counter() - start)
ok = failed == 0 and slowest < 30
print(f"model={canary['model']} failed={failed}/5 slowest={slowest:.1f}s gate={'PASS' if ok else 'FAIL'}")
sys.exit(0 if ok else 1)
