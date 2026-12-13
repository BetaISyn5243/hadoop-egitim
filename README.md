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

## Diğer yollar

Her biri bağımsız, tarayıcıda denenir. ✅ yazıldı, ⏳ planlanıyor. Plan: `docs/tracks.py`, dersler: `docs/src/tracks/`.

### Linux, ağ ve Docker

Her sistemin altındaki zemin: terminal, izinler, ağ, container.

1. ✅ [Dosyalar ve izinler](https://egitim.batuhanturgut.com/temel-1.html): Kim neyi okuyabilir, yazabilir, çalıştırabilir.
2. ⏳ Süreçler, sinyaller ve servisler: Bir program nasıl çalışır, durur ve yeniden başlar.
3. ⏳ Bir istek sunucuya nasıl ulaşır: DNS, TCP, TLS ve HTTP sırasıyla.
4. ⏳ Container ve imaj: Katmanlar, volume, port yayınlama.
5. ⏳ Compose ile çok servisli sistem: Servis adı, ağ, healthcheck, sınırlar.
6. ⏳ Bir arızayı bulmak: Log, port, disk ve bellek kontrol sırası.

### SQL ve veri modelleme

Doğru soruyu sormak ve veriyi doğru şekilde saklamak.

1. ✅ [Sorgu hangi sırayla çalışır](https://egitim.batuhanturgut.com/sql-1.html): WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.
2. ⏳ JOIN türleri: Satırlar nasıl eşleşir, neden çoğalır.
3. ⏳ Pencere fonksiyonları: Grubu bozmadan sıra, toplam ve fark.
4. ⏳ İndeks ve sorgu planı: B-tree, seçicilik, EXPLAIN okumak.
5. ⏳ İşlemler ve izolasyon: ACID, kilitler, aynı anda yazma.
6. ⏳ Modelleme: Normalizasyon ve analitik için yıldız şema.

### Algoritmalar ve veri yapıları

Aynı işin hızlı ve yavaş yolunu görmek.

1. ✅ [Arama ve büyüme hızı](https://egitim.batuhanturgut.com/algo-1.html): Doğrusal arama, ikili arama, O gösterimi.
2. ⏳ Sıralama: Merge sort ve quicksort adım adım.
3. ⏳ Hash tablosu: Çakışma, yük oranı, yeniden boyutlanma.
4. ⏳ Yığın, kuyruk ve heap: Öncelik sırası ve kullanım yerleri.
5. ⏳ Ağaç ve graf gezme: BFS, DFS, en kısa yol.
6. ⏳ Dinamik programlama: Alt problemleri bir kez çözmek.

### Sistem tasarımı

Tek sunucudan büyüyen bir servise giden kararlar.

1. ✅ [Cache](https://egitim.batuhanturgut.com/tasarim-1.html): Cache-aside, LRU ve eski veri sorunu.
2. ⏳ Yük dengeleme: Round robin, en az bağlantı, sağlık kontrolü.
3. ⏳ Veritabanını büyütmek: Replika, sharding, okuma gecikmesi.
4. ⏳ Mesaj kuyrukları: Asenkron iş, yeniden deneme, idempotency.
5. ⏳ API tasarımı: Sayfalama, sürümleme, hata dönüşleri.
6. ⏳ Uçtan uca örnek: Kısa bağlantı servisi tasarlamak.

### Uygulama güvenliği

Kendi yazdığın sistemi korumak.

1. ✅ [Parolaları saklamak](https://egitim.batuhanturgut.com/guvenlik-1.html): Hash, salt ve yavaş özet.
2. ⏳ SQL injection ve girdi doğrulama: Parametreli sorgu neden kurtarır.
3. ⏳ Oturum ve token: Cookie bayrakları, JWT’nin sınırları.
4. ⏳ XSS ve CSRF: Tarayıcıda kimin kodu çalışıyor.
5. ⏳ Gizli bilgiler: Anahtarı koddan ve imajdan uzak tutmak.
6. ⏳ Sunucuyu sıkılaştırmak: SSH, güvenlik duvarı, güncelleme.

```bash
git clone https://github.com/BetaISyn5243/hadoop-egitim.git
cd hadoop-egitim/day01-hadoop && ./proof.sh
```

Gerekenler: Docker (Compose v2), yaklaşık 6 GB boş bellek.

Öğrenme amaçlıdır: kimlik doğrulama kapalı, izinler geniş, yüksek erişilebilirlik yok. Üretimde kullanmayın.
