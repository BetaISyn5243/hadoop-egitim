#!/usr/bin/env bash
# Day 11 proof: push to Nexus, deploy to Kubernetes, roll out, break, roll back.
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d
echo "Waiting for Nexus (two minutes or so)..."
for _ in $(seq 90); do curl -sf localhost:8091/service/rest/v1/status/writable >/dev/null && break; sleep 5; done
initial=$(docker compose exec -T nexus sh -c 'cat /nexus-data/admin.password 2>/dev/null || true')
./nexus_setup.py "$initial"
for _ in $(seq 30); do echo lab-parolasi | docker login localhost:8085 -u admin --password-stdin >/dev/null 2>&1 && break; sleep 3; done
for v in v1 v2; do
  docker build -q --build-arg VERSION=$v -t localhost:8085/lab/api:$v app >/dev/null
  docker push -q localhost:8085/lab/api:$v
done

k() { docker compose exec -T k3s kubectl "$@"; }
for _ in $(seq 60); do k get nodes 2>/dev/null | grep -q ' Ready' && break; sleep 3; done
k create secret docker-registry nexus --docker-server=nexus:8082 --docker-username=admin \
  --docker-password=lab-parolasi --dry-run=client -o yaml | k apply -f - >/dev/null
ask() { k run "ask-$RANDOM" --rm -i --restart=Never --quiet --image=nexus:8082/lab/api:v1 \
  --overrides='{"spec":{"imagePullSecrets":[{"name":"nexus"}]}}' -- wget -qO- http://api; }

echo "--- deploy v1"; k apply -f /manifests/app.yaml; k rollout status deploy/api --timeout=120s; ask
echo "--- rolling update to v2"; k set image deploy/api api=nexus:8082/lab/api:v2
k rollout status deploy/api --timeout=120s; sleep 10; ask # old pods may still answer while terminating
echo "--- broken release"; k set image deploy/api api=nexus:8082/lab/api:v3
k rollout status deploy/api --timeout=40s || true
k get pods -l app=api
echo "--- rollback"; k rollout undo deploy/api; k rollout status deploy/api --timeout=120s; ask
