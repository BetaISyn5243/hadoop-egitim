from pymilvus import MilvusClient

client = MilvusClient("http://milvus:19530", timeout=10)
for name in ("hnsw", "ivf"):
    client.load_collection(name)
    rows = client.query(name, output_fields=["count(*)"])[0]["count(*)"]
    print(f"{name}: rows={rows}")
