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

Deneyleri tarayıcıda çalışır; SRE yolu dışındakiler birbirinden bağımsızdır. Plan: `docs/tracks.py`, dersler: `docs/src/tracks/`, deneyler: `docs/lab-<yol>.js`. Bir dersi denemek: `python3 tools/check_lesson.py temel-2`.

### Linux, ağ ve Docker

Her sistemin altındaki zemin: terminal, izinler, ağ, container.

1. [Dosyalar ve izinler](https://egitim.batuhanturgut.com/temel-1.html): Kim neyi okuyabilir, yazabilir, çalıştırabilir.
2. [Süreçler, sinyaller ve servisler](https://egitim.batuhanturgut.com/temel-2.html): Bir program nasıl çalışır, durur ve yeniden başlar.
3. [Bir istek sunucuya nasıl ulaşır](https://egitim.batuhanturgut.com/temel-3.html): DNS, TCP, TLS ve HTTP sırasıyla.
4. [Container ve imaj](https://egitim.batuhanturgut.com/temel-4.html): Katmanlar, volume, port yayınlama.
5. [Compose ile çok servisli sistem](https://egitim.batuhanturgut.com/temel-5.html): Servis adı, ağ, healthcheck, sınırlar.
6. [Bir arızayı bulmak](https://egitim.batuhanturgut.com/temel-6.html): Log, port, disk ve bellek kontrol sırası.

### SQL ve veri modelleme

Doğru soruyu sormak ve veriyi doğru şekilde saklamak.

1. [Sorgu hangi sırayla çalışır](https://egitim.batuhanturgut.com/sql-1.html): WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.
2. [JOIN türleri](https://egitim.batuhanturgut.com/sql-2.html): Satırlar nasıl eşleşir, neden çoğalır.
3. [Pencere fonksiyonları](https://egitim.batuhanturgut.com/sql-3.html): Grubu bozmadan sıra, toplam ve fark.
4. [İndeks ve sorgu planı](https://egitim.batuhanturgut.com/sql-4.html): B-tree, seçicilik, EXPLAIN okumak.
5. [İşlemler ve izolasyon](https://egitim.batuhanturgut.com/sql-5.html): ACID, kilitler, aynı anda yazma.
6. [Modelleme](https://egitim.batuhanturgut.com/sql-6.html): Normalizasyon ve analitik için yıldız şema.

### Algoritmalar ve veri yapıları

Aynı işin hızlı ve yavaş yolunu görmek.

1. [Arama ve büyüme hızı](https://egitim.batuhanturgut.com/algo-1.html): Doğrusal arama, ikili arama, O gösterimi.
2. [Sıralama](https://egitim.batuhanturgut.com/algo-2.html): Merge sort ve quicksort adım adım.
3. [Hash tablosu](https://egitim.batuhanturgut.com/algo-3.html): Çakışma, yük oranı, yeniden boyutlanma.
4. [Yığın, kuyruk ve heap](https://egitim.batuhanturgut.com/algo-4.html): Öncelik sırası ve kullanım yerleri.
5. [Ağaç ve graf gezme](https://egitim.batuhanturgut.com/algo-5.html): BFS, DFS, en kısa yol.
6. [Dinamik programlama](https://egitim.batuhanturgut.com/algo-6.html): Alt problemleri bir kez çözmek.

### Sistem tasarımı

Tek sunucudan büyüyen bir servise giden kararlar.

1. [Cache](https://egitim.batuhanturgut.com/tasarim-1.html): Cache-aside, LRU ve eski veri sorunu.
2. [Yük dengeleme](https://egitim.batuhanturgut.com/tasarim-2.html): Round robin, en az bağlantı, sağlık kontrolü.
3. [Veritabanını büyütmek](https://egitim.batuhanturgut.com/tasarim-3.html): Replika, sharding, okuma gecikmesi.
4. [Mesaj kuyrukları](https://egitim.batuhanturgut.com/tasarim-4.html): Asenkron iş, yeniden deneme, idempotency.
5. [API tasarımı](https://egitim.batuhanturgut.com/tasarim-5.html): Sayfalama, sürümleme, hata dönüşleri.
6. [Uçtan uca örnek](https://egitim.batuhanturgut.com/tasarim-6.html): Kısa bağlantı servisi tasarlamak.

### Uygulama güvenliği

Kendi yazdığın sistemi korumak.

1. [Parolaları saklamak](https://egitim.batuhanturgut.com/guvenlik-1.html): Hash, salt ve yavaş özet.
2. [SQL injection ve girdi doğrulama](https://egitim.batuhanturgut.com/guvenlik-2.html): Parametreli sorgu neden kurtarır.
3. [Oturum ve token](https://egitim.batuhanturgut.com/guvenlik-3.html): Cookie bayrakları, JWT’nin sınırları.
4. [XSS ve CSRF](https://egitim.batuhanturgut.com/guvenlik-4.html): Tarayıcıda kimin kodu çalışıyor.
5. [Gizli bilgiler](https://egitim.batuhanturgut.com/guvenlik-5.html): Anahtarı koddan ve imajdan uzak tutmak.
6. [Sunucuyu sıkılaştırmak](https://egitim.batuhanturgut.com/guvenlik-6.html): SSH, güvenlik duvarı, güncelleme.

### SRE, DevOps ve sistem tasarımı

Servisi ölçmek, yayınlamak, ayakta tutmak ve tasarımını savunmak. Tüm plan: [SRE-PATH.md](SRE-PATH.md).

1. [SLI ve SLO](https://egitim.batuhanturgut.com/sre-1.html): Güvenilirliği kullanıcı gözünden sayıya çevirmek.
2. [Metrikler ve yüzdelikler](https://egitim.batuhanturgut.com/sre-2.html): Dört altın sinyal, histogram, ortalamanın sakladığı.
3. [Hata bütçesi ve burn rate uyarıları](https://egitim.batuhanturgut.com/sre-3.html): Yalnız önemli olduğunda uyandıran uyarı.
4. [Yapılandırılmış log ve dağıtık izleme](https://egitim.batuhanturgut.com/sre-4.html): Bir isteği servisler boyunca takip etmek.
5. [Olay yönetimi ve postmortem](https://egitim.batuhanturgut.com/sre-5.html): Roller, iletişim, suçlamasız inceleme.
6. [Timeout, retry ve yeniden deneme fırtınası](https://egitim.batuhanturgut.com/sre-6.html): Yardım eden denemeyi zarar verenden ayırmak.
7. [Aşırı yük ve zincirleme arıza](https://egitim.batuhanturgut.com/sre-7.html): Yük atma, circuit breaker, geri basınç.
8. [Kapasite hesabı ve yük testi](https://egitim.batuhanturgut.com/sre-8.html): Little yasası, boş pay, ilk darboğaz.
9. [CI/CD hattı](https://egitim.batuhanturgut.com/sre-9.html): Bir kez derle, aynı paketi ilerlet, geri dönebil.
10. [Güvenli yayın](https://egitim.batuhanturgut.com/sre-10.html): Canary, özellik bayrağı, kesintisiz şema değişikliği.
15. [Tutarlılık, çoğunluk ve lider seçimi](https://egitim.batuhanturgut.com/sre-15.html): Ağ bölününce ne çalışır, neden.

### Savunma güvenliği (mavi takım)

Saldırıyı loglardan fark etmek, durdurmak ve tekrarını önlemek. Plan: [BLUE-PATH.md](BLUE-PATH.md).

1. [Log okumak](https://egitim.batuhanturgut.com/mavi-1.html): Ham satırdan alanlara, tek saat dilimine.
2. [Toplama ve arama](https://egitim.batuhanturgut.com/mavi-2.html): SIEM hattı, süzme, gruplama.
3. [Saldırıyı adlandırmak: MITRE ATT&CK](https://egitim.batuhanturgut.com/mavi-3.html): Taktik, teknik ve kanıt.
4. [Tespit kuralı yazmak: Sigma](https://egitim.batuhanturgut.com/mavi-4.html): Kural, sorguya çevirme, sınama.
5. [Alarm ayıklama (triyaj)](https://egitim.batuhanturgut.com/mavi-5.html): Doğru ve yanlış alarm, eşik, öncelik.
6. [Olay müdahalesi](https://egitim.batuhanturgut.com/mavi-6.html): Kanıt, sınırlandırma, zaman çizelgesi, rapor.
7. [Linux sunucuda iz sürmek](https://egitim.batuhanturgut.com/mavi-7.html): auditd, süreçler, kalıcılık noktaları.
8. [Ağ trafiğini izlemek](https://egitim.batuhanturgut.com/mavi-8.html): DNS ve akış kayıtları, beacon ve DNS ile veri kaçırma.
9. [Web saldırılarını loglarda görmek](https://egitim.batuhanturgut.com/mavi-9.html): Tarama, injection denemesi, web shell, WAF.
10. [Kimlik saldırıları](https://egitim.batuhanturgut.com/mavi-10.html): SSO, MFA yorgunluğu, parola püskürtme, imkânsız seyahat, oturum hırsızlığı.
11. [Zafiyet yönetimi](https://egitim.batuhanturgut.com/mavi-11.html): CVE, CVSS, EPSS, KEV ve yama önceliği.
12. Boru hattını korumak (planlanıyor): Sır, bağımlılık ve imaj taraması, SBOM, CI yetkileri.
13. Container ve Kubernetes güvenliği (planlanıyor): En az yetki, RBAC, ağ kuralları, çalışma anı tespiti.
14. Bulut güvenliği (planlanıyor): IAM, açık depolama, denetim kayıtları.
15. Tespit mühendisliği (planlanıyor): Kural testleri, CI, kapsama ve ayar döngüsü.
16. Bitirme tatbikatı (planlanıyor): Bilinmeyen bir veriden olay raporuna.

```bash
git clone https://github.com/BetaISyn5243/hadoop-egitim.git
cd hadoop-egitim/day01-hadoop && ./proof.sh
```

Gerekenler: Docker (Compose v2), yaklaşık 6 GB boş bellek.

Öğrenme amaçlıdır: kimlik doğrulama kapalı, izinler geniş, yüksek erişilebilirlik yok. Üretimde kullanmayın.
