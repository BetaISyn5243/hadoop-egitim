#!/usr/bin/env python3
"""Set the lab admin password and create a Docker registry in Nexus: ./nexus_setup.py <initial-password>"""
import base64
import json
import sys
import urllib.error
import urllib.request

API = "http://localhost:8091/service/rest/v1"
PASSWORD = "lab-parolasi"  # lab only, Nexus is bound to localhost


def call(method, path, password, body=None, content="application/json"):
    auth = base64.b64encode(f"admin:{password}".encode()).decode()
    data = body if isinstance(body, bytes) else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(API + path, data=data, method=method,
                                 headers={"Authorization": f"Basic {auth}", "Content-Type": content})
    try:
        urllib.request.urlopen(req).close()
    except urllib.error.HTTPError as e:
        if not (e.code == 400 and b"already" in e.read().lower()):
            raise


if len(sys.argv) > 1 and sys.argv[1]:
    call("PUT", "/security/users/admin/change-password", sys.argv[1], PASSWORD.encode(), "text/plain")
call("PUT", "/security/realms/active", PASSWORD, ["NexusAuthenticatingRealm", "DockerToken"])
try:
    call("POST", "/repositories/docker/hosted", PASSWORD, {
        "name": "lab-docker", "online": True,
        "storage": {"blobStoreName": "default", "strictContentTypeValidation": True, "writePolicy": "ALLOW"},
        "docker": {"v1Enabled": False, "forceBasicAuth": True, "httpPort": 8082}})
except urllib.error.HTTPError as e:
    if e.code != 400:
        raise
print("nexus ready: repository lab-docker on port 8082")
