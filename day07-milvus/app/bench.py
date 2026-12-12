"""Recall against latency: the same vectors in Milvus (HNSW, IVF) and pgvector (HNSW).

The vectors are synthetic clusters, so absolute numbers mean nothing outside this lab.
"""
import time

import numpy as np
import psycopg
from pymilvus import DataType, MilvusClient

N, DIM, Q, K = 50_000, 128, 200, 10
rng = np.random.default_rng(7)
centres = rng.normal(size=(200, DIM))


def sample(n):
    v = centres[rng.integers(0, len(centres), n)] + rng.normal(scale=1.2, size=(n, DIM))
    return (v / np.linalg.norm(v, axis=1, keepdims=True)).astype(np.float32)


data, queries = sample(N), sample(Q)
truth = np.argsort(-(queries @ data.T), axis=1)[:, :K]  # exact search: the reference answer


def measure(label, search):
    hits, times = 0, []
    for q, expected in zip(queries, truth):
        start = time.perf_counter()
        found = search(q)
        times.append((time.perf_counter() - start) * 1000)
        hits += len(set(found) & set(expected.tolist()))
    print(f"{label:28} recall@{K}={hits / (Q * K):.3f}  p50={np.percentile(times, 50):5.1f} ms  "
          f"p95={np.percentile(times, 95):5.1f} ms", flush=True)


def milvus_run(name, index_type, build, variants):
    client = MilvusClient("http://milvus:19530")
    if client.has_collection(name):
        client.drop_collection(name)
    schema = client.create_schema()
    schema.add_field("id", DataType.INT64, is_primary=True)
    schema.add_field("v", DataType.FLOAT_VECTOR, dim=DIM)
    client.create_collection(name, schema=schema)
    for i in range(0, N, 5000):
        client.insert(name, [{"id": j, "v": data[j]} for j in range(i, i + 5000)])
    client.flush(name)
    index = client.prepare_index_params()
    index.add_index("v", index_type=index_type, metric_type="IP", params=build)
    start = time.perf_counter()
    client.create_index(name, index)
    client.load_collection(name)
    print(f"-- Milvus {index_type} {build}: index ready in {time.perf_counter() - start:.0f} s")
    for params in variants:
        measure(f"milvus {index_type} {params}", lambda q: [
            hit["id"] for hit in client.search(name, [q], limit=K, search_params={"params": params})[0]])


def pg_run():
    with psycopg.connect("host=pg user=postgres password=lab", autocommit=True) as db:
        db.execute("CREATE EXTENSION IF NOT EXISTS vector")
        db.execute("DROP TABLE IF EXISTS docs")
        db.execute(f"CREATE TABLE docs (id int PRIMARY KEY, v vector({DIM}))")
        with db.cursor().copy("COPY docs FROM STDIN") as copy:
            for i, v in enumerate(data):
                copy.write_row((i, "[" + ",".join(map(str, v)) + "]"))
        start = time.perf_counter()
        db.execute("SET maintenance_work_mem = '256MB'")
        db.execute("CREATE INDEX ON docs USING hnsw (v vector_ip_ops) WITH (m = 16, ef_construction = 200)")
        print(f"-- pgvector HNSW: index ready in {time.perf_counter() - start:.0f} s")
        for ef in (16, 64, 256):
            db.execute(f"SET hnsw.ef_search = {ef}")
            measure(f"pgvector HNSW ef_search={ef}", lambda q: [r[0] for r in db.execute(
                "SELECT id FROM docs ORDER BY v <#> %s::vector LIMIT %s",
                ("[" + ",".join(map(str, q)) + "]", K))])


milvus_run("hnsw", "HNSW", {"M": 16, "efConstruction": 200}, [{"ef": 16}, {"ef": 64}, {"ef": 256}])
milvus_run("ivf", "IVF_FLAT", {"nlist": 1024}, [{"nprobe": 1}, {"nprobe": 16}, {"nprobe": 128}])
pg_run()
