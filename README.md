# hadoop-egitim

Docker ile 12 günlük veri platformu ve LLM operasyonu eğitimi (Türkçe). *A 12-day hands-on course in Turkish on data platforms and LLM operations, run on one machine with Docker Compose.*

Sayfalar `docs/src/` içindeki parçalardan üretilir: `python3 docs/build.py`.

**Oku:** https://egitim.batuhanturgut.com/

## Yol haritası

Yeni konu eklemek için `docs/roadmap.py`; algoritma simülasyonları `docs/algo.js`.

### 1. Veri platformu

Büyük veriyi saklamak, sorgulamak ve dağıtık işlemek.

| Gün | Konu | Klasör |
|---|---|---|
| 1 | HDFS ve YARN: dosya yaz, wordcount, DataNode arızası | [day01-hadoop](day01-hadoop/) |
| 2 | Hive ve Trino: external tablo, partition, iki motorla aynı veri | [day02-hive-trino](day02-hive-trino/) |
| 3 | Spark: plan okuma, skew, worker arızası, History Server | [day03-spark](day03-spark/) |

Tarayıcıda dene: [Consistent hashing](https://egitim.batuhanturgut.com/algoritmalar.html#hashing), [MapReduce ve shuffle](https://egitim.batuhanturgut.com/algoritmalar.html#mapreduce)

### 2. Akan veri ve orkestrasyon

Veriyi geldiği anda işlemek ve işleri sıraya koymak.

| Gün | Konu | Klasör |
|---|---|---|
| 4 | Kafka: replikasyon, consumer group, lag, rebalance, broker arızası | [day04-kafka](day04-kafka/) |
| 5 | Spark Structured Streaming ve NiFi: checkpoint, back pressure | [day05-streaming](day05-streaming/) |
| 6 | Airflow: retry, backfill, idempotency | [day06-airflow](day06-airflow/) |

Tarayıcıda dene: [Partition ve consumer group](https://egitim.batuhanturgut.com/algoritmalar.html#partition), [DAG zamanlama](https://egitim.batuhanturgut.com/algoritmalar.html#dag)

### 3. Yapay zekâ altyapısı

Vektör araması ve modeli verimli sunmak.

| Gün | Konu | Klasör |
|---|---|---|
| 7 | Milvus ve pgvector: HNSW, IVF, recall ve gecikme | [day07-milvus](day07-milvus/) |
| 8 | vLLM: GPU, batching, TTFT, bellek hatası (NVIDIA GPU gerekir) | [day08-serving](day08-serving/) |

Tarayıcıda dene: [Yaklaşık en yakın komşu (IVF)](https://egitim.batuhanturgut.com/algoritmalar.html#ivf), [Continuous batching](https://egitim.batuhanturgut.com/algoritmalar.html#batching)

### 4. LLMOps

Model servisini izlemek, güvenle yayınlamak ve korumak.

| Gün | Konu | Klasör |
|---|---|---|
| 9 | Prometheus ve Grafana: LLM metrikleri, uyarı | [day09-observability](day09-observability/) |
| 10 | LLMOps: kalite kapısı, canary, rollback, fallback | [day10-llmops](day10-llmops/) |

Tarayıcıda dene: [Token bucket ile hız sınırı](https://egitim.batuhanturgut.com/algoritmalar.html#bucket), [Circuit breaker ve fallback](https://egitim.batuhanturgut.com/algoritmalar.html#breaker)

### 5. Kubernetes ve operasyon

Servisi kümede çalıştırmak ve arızayı yönetmek.

| Gün | Konu | Klasör |
|---|---|---|
| 11 | Kubernetes (K3s) ve Nexus: deploy, rolling update, rollback | [day11-kubernetes](day11-kubernetes/) |
| 12 | Olay yönetimi: kör arıza tatbikatı ve rapor | [day12-incidents](day12-incidents/) |

Tarayıcıda dene: [Rolling update](https://egitim.batuhanturgut.com/algoritmalar.html#rolling), [SLO ve hata bütçesi](https://egitim.batuhanturgut.com/algoritmalar.html#budget)

```bash
git clone https://github.com/BetaISyn5243/hadoop-egitim.git
cd hadoop-egitim/day01-hadoop && ./proof.sh
```

Gerekenler: Docker (Compose v2), yaklaşık 6 GB boş bellek.

Öğrenme amaçlıdır: kimlik doğrulama kapalı, izinler geniş, yüksek erişilebilirlik yok. Üretimde kullanmayın.
