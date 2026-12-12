#!/usr/bin/env python3
"""Build a two-processor NiFi flow over the REST API: GenerateFlowFile -> LogAttribute.

Usage: nifi_flow.py create | start-source | start-sink | stop-sink | status
"""
import json
import sys
import urllib.request

API = "http://localhost:8443/nifi-api"


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as res:
        return json.load(res)


def flow():
    return call("GET", "/flow/process-groups/root")["processGroupFlow"]


def processor(name):
    return next(p for p in flow()["flow"]["processors"] if p["component"]["name"] == name)


def set_state(name, state):
    p = processor(name)
    call("PUT", f"/processors/{p['id']}/run-status", {"revision": p["revision"], "state": state})


def create():
    root = flow()["id"]

    def add(name, kind, x, config):
        return call("POST", f"/process-groups/{root}/processors", {"revision": {"version": 0}, "component": {
            "type": f"org.apache.nifi.processors.standard.{kind}", "name": name,
            "position": {"x": x, "y": 0}, "config": config}})

    source = add("uretici", "GenerateFlowFile", 0, {"schedulingPeriod": "10 ms"})
    sink = add("tuketici", "LogAttribute", 600, {"autoTerminatedRelationships": ["success"]})
    end = lambda p: {"id": p["id"], "groupId": root, "type": "PROCESSOR"}
    call("POST", f"/process-groups/{root}/connections", {"revision": {"version": 0}, "component": {
        "source": end(source), "destination": end(sink), "selectedRelationships": ["success"],
        "backPressureObjectThreshold": 500}})


def status():
    s = call("GET", "/flow/process-groups/root/status")["processGroupStatus"]["aggregateSnapshot"]
    print(f"queued={s['flowFilesQueued']}")


actions = {"create": create, "start-source": lambda: set_state("uretici", "RUNNING"),
           "start-sink": lambda: set_state("tuketici", "RUNNING"),
           "stop-sink": lambda: set_state("tuketici", "STOPPED"), "status": status}
actions[sys.argv[1]]()
