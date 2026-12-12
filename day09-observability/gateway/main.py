"""LLM gateway: routes to stable or canary, falls back on errors, exports metrics."""
import json
import random
import time
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from pydantic import BaseModel

ROUTES = Path("/conf/routes.json")
REQUESTS = Counter("llm_requests_total", "Calls to a model", ["route", "model", "status"])
LATENCY = Histogram("llm_latency_seconds", "Model call duration", ["route", "model"],
                    buckets=(0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 30))
TOKENS = Counter("llm_tokens_total", "Generated tokens", ["route", "model"])
FALLBACKS = Counter("llm_fallbacks_total", "Answers served by the fallback")

app = FastAPI()


class Question(BaseModel):
    prompt: str


async def call(route: str, target: dict, prompt: str) -> str:
    labels = (route, target["model"])
    start = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.post(f"http://{target['server']}:11434/api/generate", json={
                "model": target["model"], "prompt": prompt, "stream": False,
                "options": {"num_predict": 30, "temperature": 0}})
            res.raise_for_status()
    except httpx.HTTPError:
        REQUESTS.labels(*labels, "error").inc()
        raise
    finally:
        LATENCY.labels(*labels).observe(time.perf_counter() - start)
    body = res.json()
    REQUESTS.labels(*labels, "ok").inc()
    TOKENS.labels(*labels).inc(body.get("eval_count", 0))
    return body["response"]


@app.post("/ask")
async def ask(q: Question):
    routes = json.loads(ROUTES.read_text())  # read every time: a release is a file change
    route = "canary" if random.random() * 100 < routes["canary_percent"] else "stable"
    for name in (route, "fallback"):
        try:
            answer = await call(name, routes[name], q.prompt)
        except httpx.HTTPError:
            continue
        if name == "fallback":
            FALLBACKS.inc()
        return {"route": name, "model": routes[name]["model"], "answer": answer}
    raise HTTPException(503, "no model available")


@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
