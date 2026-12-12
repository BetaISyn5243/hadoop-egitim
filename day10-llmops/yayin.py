#!/usr/bin/env python3
"""Release tool for the day 9 gateway: status | canary <percent> | promote | rollback | break"""
import json
import shutil
import sys
from pathlib import Path

CONF = Path(__file__).resolve().parent.parent / "day09-observability/gateway/conf/routes.json"
PREVIOUS = Path(__file__).resolve().parent / "previous.json"
routes = json.loads(CONF.read_text())


def save(new):
    shutil.copy(CONF, PREVIOUS)
    CONF.write_text(json.dumps(new, indent=2) + "\n")


cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
if cmd == "canary":
    save({**routes, "canary_percent": int(sys.argv[2])})
elif cmd == "promote":
    save({**routes, "stable": routes["canary"], "canary_percent": 0})
elif cmd == "break":  # a bad release: the canary points at a model that does not exist
    save({**routes, "canary": {"server": "model-b", "model": "yok:1b"}, "canary_percent": 50})
elif cmd == "rollback":
    shutil.copy(PREVIOUS, CONF)
elif cmd != "status":
    sys.exit(__doc__)
now = json.loads(CONF.read_text())
print(f"stable={now['stable']['model']} canary={now['canary']['model']} canary_percent={now['canary_percent']}")
