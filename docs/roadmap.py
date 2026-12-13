"""The roadmap: areas in learning order. build.py, the home page and the lab panel read this.

"days" are course days, "algos" are browser-only simulations (algo.js), "planned" is not written yet.
"""

AREAS = [
    {"id": "veri", "title": "Veri platformu", "goal": "Büyük veriyi saklamak, sorgulamak ve dağıtık işlemek.",
     "days": [1, 2, 3], "algos": [("hashing", "Consistent hashing"), ("mapreduce", "MapReduce ve shuffle")],
     "planned": ["Tablo formatları: Iceberg ve Delta"]},
    {"id": "akis", "title": "Akan veri ve orkestrasyon", "goal": "Veriyi geldiği anda işlemek ve işleri sıraya koymak.",
     "days": [4, 5, 6], "algos": [("partition", "Partition ve consumer group"), ("dag", "DAG zamanlama")],
     "planned": ["Değişiklik yakalama (CDC): Debezium"]},
    {"id": "ai", "title": "Yapay zekâ altyapısı", "goal": "Vektör araması ve modeli verimli sunmak.",
     "days": [7, 8], "algos": [("ivf", "Yaklaşık en yakın komşu (IVF)"), ("batching", "Continuous batching")],
     "planned": ["RAG kalitesini ölçmek"]},
    {"id": "llmops", "title": "LLMOps", "goal": "Model servisini izlemek, güvenle yayınlamak ve korumak.",
     "days": [9, 10], "algos": [("bucket", "Token bucket ile hız sınırı"), ("breaker", "Circuit breaker ve fallback")],
     "planned": ["Dağıtık izleme (tracing) ve maliyet takibi"]},
    {"id": "ops", "title": "Kubernetes ve operasyon", "goal": "Servisi kümede çalıştırmak ve arızayı yönetmek.",
     "days": [11, 12], "algos": [("rolling", "Rolling update"), ("budget", "SLO ve hata bütçesi")],
     "planned": ["Güvenlik: kimlik doğrulama ve gizli bilgiler"]},
]


def area_of(day):
    return next(a for a in AREAS if day in a["days"])
