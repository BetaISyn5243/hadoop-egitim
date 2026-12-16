"""Request flows and failure cases per day. build.py turns them into the "istek" and "vaka" sections.

A step is "A>B|arrow label|what happens". Prefix the label with "!" for a failing call.
"""


def case(name, actors, steps, symptom="", cause="", fix="", cmd=""):
    return {"name": name, "actors": actors.split(","), "steps": [s.split("|") for s in steps],
            "symptom": symptom, "cause": cause, "fix": fix, "cmd": cmd}


HDFS = "İstemci,NameNode,DataNode 1,DataNode 2"
HIVE = "İstemci,HiveServer2,Metastore,Trino,HDFS"
SPARK = "spark-submit,Master,Worker,HDFS"
KAFKA = "Producer,Broker 1 (lider),Broker 2,Broker 3,Consumer"
STREAM = "Üretici,Kafka,Spark işi,HDFS"
AIR = "Scheduler,topla,parcala,yukle"
VEC = "Uygulama,Milvus,pgvector"
VLLM = "İstemci,vLLM API,Zamanlayıcı,GPU"
GW = "Kullanıcı,Gateway,model-a,model-b,Prometheus"
REL = "Sen,kapi.py,routes.json,Gateway,Canary model"
K8S = "kubectl,K3s API,Node,Nexus"

FLOWS = {
    1: [
        case("Dosya yazma", HDFS, [
            "İstemci>NameNode|create /dosya|İstemci önce yalnız adres sorar. Veri NameNode'dan geçmez.",
            "NameNode>İstemci|blok → DN1, DN2|NameNode hangi düğümlere yazılacağını söyler.",
            "İstemci>DataNode 1|blok verisi|Veri doğrudan ilk DataNode'a gider.",
            "DataNode 1>DataNode 2|kopya|İlk düğüm bloğu ikinciye aktarır (replikasyon 2).",
            "DataNode 2>DataNode 1|ack|İkinci kopya yazıldı.",
            "DataNode 1>İstemci|ack|İstemci ancak şimdi başarı görür.",
        ]),
        case("DataNode düştü", HDFS, [
            "İstemci>NameNode|open /dosya|Okuma isteği.",
            "NameNode>İstemci|DN1, DN2|Bloğun iki kopyasının yeri döner.",
            "İstemci>DataNode 1|!oku: bağlantı yok|İlk düğüm kapalı.",
            "İstemci>DataNode 2|oku|İstemci listedeki sonraki kopyaya geçer.",
            "DataNode 2>İstemci|veri|Dosya okunur, kullanıcı hata görmez.",
        ], "Dosya okunuyor ama rapor “under replicated blocks” diyor.",
            "Kopyalardan biri erişilemez.", "Düğümü geri aç; NameNode eksik kopyayı tamamlar.",
            "docker compose exec namenode hdfs fsck / | tail -20\ndocker compose up -d"),
        case("NameNode kapalı", HDFS, [
            "İstemci>NameNode|!open /dosya|Adres defteri yok.",
            "NameNode>İstemci|!Connection refused|Bloklar DataNode'larda duruyor ama yerleri bilinmiyor.",
        ], "Her hdfs komutu “Connection refused” veriyor.", "NameNode tek nokta: kapalıysa dosya sistemi yok.",
            "Loguna bak, yeniden başlat. Üretimde bunun için yedek NameNode (HA) kurulur.",
            "docker compose logs namenode | tail -30\ndocker compose up -d namenode"),
    ],
    2: [
        case("Hive sorgusu", HIVE, [
            "İstemci>HiveServer2|SELECT ...|SQL, beeline üzerinden gelir.",
            "HiveServer2>Metastore|tablo nerede?|Şema ve dosya yolu metastore'dadır.",
            "Metastore>HiveServer2|kolonlar + HDFS yolu|Tablo bir klasör artı bir tanımdır.",
            "HiveServer2>HDFS|dosyaları oku|Sorgu işe çevrilip veri okunur.",
            "HDFS>HiveServer2|satırlar|",
            "HiveServer2>İstemci|sonuç|",
        ]),
        case("Trino aynı tabloyu okur", HIVE, [
            "İstemci>Trino|SELECT ...|Aynı veri, farklı motor.",
            "Trino>Metastore|tablo nerede?|Ortak katalog.",
            "Metastore>Trino|HDFS yolu|",
            "Trino>HDFS|paralel oku|Trino bellekte çalışır.",
            "Trino>İstemci|aynı sonuç|HiveServer2 kapalı olsa da bu yol çalışır.",
        ], "HiveServer2 kapalı ama rapor hâlâ gerekli.", "İki motor bağımsız; yalnız katalog ve dosyalar ortak.",
            "Sorguyu Trino'dan çalıştır.", 'docker compose exec trino trino --execute "SHOW TABLES FROM hive.default"'),
        case("Metastore kapalı", HIVE, [
            "İstemci>Trino|SELECT ...|",
            "Trino>Metastore|!tablo nerede?|Cevap yok.",
            "Trino>İstemci|!metastore hatası|Testte yarım dakika kadar sonra hata döndü.",
        ], "Sorgu bir süre bekliyor, sonra metastore bağlantı hatasıyla düşüyor.", "Katalog olmadan motor dosyanın nerede olduğunu bilemez.",
            "Metastore'u aç, logunu kontrol et.", "docker compose up -d metastore\ndocker compose logs metastore | tail -20"),
        case("Permission denied", HIVE, [
            "İstemci>HiveServer2|bağlan|",
            "HiveServer2>HDFS|!scratch klasörü oluştur|HDFS hazır değil ya da klasör yetkisi yok.",
            "HiveServer2>İstemci|!Permission denied|",
        ], "HiveServer2 açılıyor ama sorguda “Permission denied”.", "HDFS'ten önce başlamış ve çalışma klasörleri yok. Bu hatayı kurarken gördük.",
            "Önce HDFS'i aç, sonra klasörleri oluşturup Hive'ı başlat.",
            "docker compose up -d namenode datanode\n./proof.sh"),
    ],
    3: [
        case("İş akışı", SPARK, [
            "spark-submit>Master|uygulama gönder|Driver kaynak ister.",
            "Master>Worker|executor aç|Worker üzerinde çalışan süreç açılır.",
            "spark-submit>Worker|görevler|Driver veriyi parçalara bölüp görev dağıtır.",
            "Worker>HDFS|bölümü oku|Her görev bir bölüm okur.",
            "Worker>Worker|shuffle|join ve groupBy için veri yeniden dağıtılır: en pahalı adım.",
            "Worker>spark-submit|sonuç|",
        ]),
        case("Worker öldü", SPARK, [
            "spark-submit>Worker|görev|",
            "Worker>spark-submit|!kayboldu|Süreç öldürüldü.",
            "spark-submit>Master|yeni kaynak|",
            "spark-submit>Worker|aynı görevi tekrar|Kalan worker'da yeniden çalışır.",
            "Worker>spark-submit|sonuç|Testte sonuç yine doğru çıktı.",
        ], "Logda “Lost executor”.", "Makine ya da süreç gitti.", "Spark görevi kendisi yeniden dener; kapasiteyi geri getir.",
            "docker compose up -d spark-worker"),
        case("Join yavaş", SPARK, [
            "spark-submit>Worker|join planı|Planlayıcı küçük tabloyu yayınlamadı.",
            "Worker>Worker|!büyük shuffle|Bir anahtar çok büyükse tek görev uzar (skew).",
            "Worker>spark-submit|geç sonuç|",
        ], "Bir görev diğerlerinden çok uzun sürüyor.", "Veri çarpıklığı ve broadcast yerine shuffle join.",
            "Küçük tabloyu F.broadcast ile yayınla; History Server'da görev sürelerine bak.",
            "buyuk.join(F.broadcast(kucuk), 'sehir')"),
        case("Kopya sayısı fazla", SPARK, [
            "spark-submit>HDFS|3 kopya yaz|Spark varsayılanı 3.",
            "HDFS>spark-submit|!2 düğüm var|Kopyalardan biri yazılamaz.",
        ], "Under-replicated uyarıları.", "Küme 2 DataNode'lu, istemci 3 kopya istiyor.",
            "İstemci ayarını kümeye uydur.", "--conf spark.hadoop.dfs.replication=2"),
    ],
    4: [
        case("Mesaj yazma ve okuma", KAFKA, [
            "Producer>Broker 1 (lider)|send (acks=all)|Mesaj partition'ın liderine gider.",
            "Broker 1 (lider)>Broker 2|kopyala|",
            "Broker 1 (lider)>Broker 3|kopyala|",
            "Broker 2>Broker 1 (lider)|ack|",
            "Broker 1 (lider)>Producer|teslim edildi|Yeterli kopya yazınca onay döner.",
            "Consumer>Broker 1 (lider)|poll (offset)|Consumer kendisi ister; Kafka itmez.",
            "Broker 1 (lider)>Consumer|mesajlar|Okuduktan sonra offset kaydedilir.",
        ]),
        case("Bir broker düştü", KAFKA, [
            "Producer>Broker 1 (lider)|send|",
            "Broker 1 (lider)>Broker 2|kopyala|",
            "Broker 1 (lider)>Broker 3|!ulaşılamıyor|ISR 3'ten 2'ye iner.",
            "Broker 1 (lider)>Producer|teslim edildi|min.insync.replicas=2 sağlanıyor. Testte 300 mesajda 0 hata.",
        ], "Describe çıktısında ISR eksik.", "Bir broker kapalı.", "Yazma sürer; broker'ı geri aç.",
            "docker compose up -d"),
        case("İki broker düştü", KAFKA, [
            "Producer>Broker 1 (lider)|send|",
            "Broker 1 (lider)>Broker 2|!yok|",
            "Broker 1 (lider)>Broker 3|!yok|",
            "Broker 1 (lider)>Producer|!_MSG_TIMED_OUT|Güvence verilemediği için yazma reddedilir.",
        ], "Producer _MSG_TIMED_OUT veriyor.", "ISR alt sınırın altında ve controller çoğunluğu kayboldu.",
            "Broker'ları aç. acks'i düşürmek çözüm değil, veri kaybı demek.", "docker compose up -d"),
        case("Lag büyüyor", KAFKA, [
            "Producer>Broker 1 (lider)|hızlı yazar|",
            "Consumer>Broker 1 (lider)|!yavaş okur|Üretim hızı tüketimi geçiyor.",
            "Broker 1 (lider)>Consumer|geriden gelen mesajlar|Aradaki fark lag'dir.",
        ], "LAG sütunu sürekli artıyor.", "Consumer yetmiyor.",
            "Aynı grupta consumer ekle; partition sayısından fazlası boş bekler.",
            "docker compose exec kafka-1 /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka-1:9092 --describe --all-groups"),
    ],
    5: [
        case("Olaydan dosyaya", STREAM, [
            "Üretici>Kafka|olay|",
            "Spark işi>Kafka|3 sn'de bir çek|Mikro-batch.",
            "Kafka>Spark işi|yeni offsetler|",
            "Spark işi>HDFS|Parquet yaz|",
            "Spark işi>HDFS|checkpoint|Hangi offsete kadar yazıldığı kaydedilir.",
        ]),
        case("İş öldürüldü", STREAM, [
            "Üretici>Kafka|olaylar birikir|İş kapalıyken Kafka saklar.",
            "Spark işi>HDFS|checkpoint oku|Yeniden açılınca kaldığı yeri öğrenir.",
            "Spark işi>Kafka|o offsetten çek|",
            "Spark işi>HDFS|eksikleri yaz|Testte 2000 olayın 2000'i tekil: kayıp da tekrar da yok.",
        ], "İş durmuş, veri gelmeye devam ediyor.", "Süreç öldü ya da container yeniden başladı.",
            "İşi aynı checkpoint ile yeniden başlat. Checkpoint'i silme.", "./akis.sh start\n./akis.sh count"),
        case("NiFi hedefi durdu", "Kaynak,NiFi kuyruğu,Hedef işlemci", [
            "Kaynak>NiFi kuyruğu|500 kayıt|",
            "NiFi kuyruğu>Hedef işlemci|!durdurulmuş|Kuyruk birikir, veri kaybolmaz.",
            "NiFi kuyruğu>Kaynak|back pressure|Kuyruk dolunca kaynak yavaşlatılır.",
            "NiFi kuyruğu>Hedef işlemci|açılınca boşalır|Testte 500'den 0'a indi.",
        ], "NiFi arayüzünde bağlantıda sayı büyüyor.", "Sonraki işlemci durmuş ya da hata veriyor.",
            "İşlemciyi başlat, bulletin uyarısını oku."),
    ],
    6: [
        case("Hata ve yeniden deneme", AIR, [
            "Scheduler>topla|başlat|",
            "topla>parcala|metin (XCom)|",
            "Scheduler>parcala|1. deneme|",
            "parcala>Scheduler|!geçici hata|Lab bilerek ilk denemeyi düşürür.",
            "Scheduler>parcala|10 sn sonra tekrar|retries=2.",
            "parcala>yukle|parçalar|",
            "yukle>Scheduler|success|Dosya gün başına bir tane; tekrar çalışsa üstüne yazar.",
        ], "Task “up_for_retry”.", "Geçici dış hata.", "Retry ve bekleme süresi tanımla; task'ı tekrar çalışabilir yaz."),
        case("Tüm denemeler başarısız", AIR, [
            "Scheduler>parcala|3 deneme|",
            "parcala>Scheduler|!failed|",
            "Scheduler>yukle|!upstream_failed|Sonraki görev hiç çalışmaz.",
        ], "DAG run kırmızı.", "Kalıcı hata: kod, yetki ya da kapalı servis.",
            "Log'u oku, düzelt, yalnız başarısız task'ı temizle.",
            "docker compose exec airflow airflow tasks clear dokuman_hatti -s 2026-12-01 -e 2026-12-01 --only-failed -y"),
        case("Geçmiş günleri doldur", AIR, [
            "Scheduler>topla|3 gün, 3 run|Her run'ın kendi mantıksal tarihi var.",
            "topla>parcala|o günün metni|",
            "parcala>yukle|parçalar|",
            "yukle>Scheduler|3 dosya|Idempotent olduğu için güvenle tekrarlanır.",
        ], "Geçmiş tarihler boş.", "catchup=False: eski günler kendiliğinden çalışmaz.", "Backfill komutu kullan.",
            "docker compose exec airflow airflow dags backfill dokuman_hatti -s 2026-12-01 -e 2026-12-03"),
    ],
    7: [
        case("Benzer arama", VEC, [
            "Uygulama>Milvus|vektör + top_k|Soru vektöre çevrilmiş halde gelir.",
            "Milvus>Uygulama|en yakın kayıtlar|İndeks sayesinde hepsini taramaz (yaklaşık sonuç).",
            "Uygulama>pgvector|ORDER BY mesafe|Aynı iş Postgres içinde.",
            "pgvector>Uygulama|satırlar|",
        ]),
        case("Sonuçlar kötü", VEC, [
            "Uygulama>Milvus|nprobe=1|Yalnız bir kümeye bakılır.",
            "Milvus>Uygulama|!recall 0,42|Doğru komşuların yarıdan çoğu kaçtı.",
            "Uygulama>Milvus|nprobe=16|",
            "Milvus>Uygulama|recall 1,00|Daha çok küme taranır; sonuç doğru.",
        ], "Arama hızlı ama alakasız sonuç dönüyor.", "Arama parametresi (nprobe ya da ef) çok düşük.",
            "Kesin aramayla karşılaştırıp recall ölç, parametreyi artır.", "docker compose exec app python bench.py"),
        case("pkg_resources yok", "pip,pymilvus,Uygulama", [
            "pip>pymilvus|kur|",
            "Uygulama>pymilvus|!import|pkg_resources bulunamadı.",
        ], "ModuleNotFoundError: pkg_resources.", "Yeni setuptools bu modülü kaldırdı; bu sürüm hâlâ kullanıyor.",
            "Sürümü sabitle ve imajı yeniden kur.", 'pip install "setuptools<80"'),
    ],
    8: [
        case("Üretim isteği", VLLM, [
            "İstemci>vLLM API|/v1/completions|OpenAI uyumlu istek.",
            "vLLM API>Zamanlayıcı|kuyruğa al|",
            "Zamanlayıcı>GPU|batch|Gelen istekler aynı adımda birlikte işlenir.",
            "GPU>Zamanlayıcı|birer token|Biten istek çıkar, yenisi hemen girer.",
            "vLLM API>İstemci|cevap|Eşzamanlılık artınca toplam token/sn yükselir (testte 177 → 7907).",
        ]),
        case("KV cache yeri yok", VLLM, [
            "vLLM API>GPU|modeli yükle|",
            "GPU>vLLM API|!No available memory for the cache blocks|Model sığdı ama cache'e yer kalmadı.",
        ], "Sunucu açılışta kapanıyor.", "gpu-memory-utilization çok düşük: ağırlıklardan sonra KV cache'e yer kalmıyor.",
            "Oranı artır.", "GPU_FRACTION=0.4 docker compose up -d"),
        case("GPU başka süreçlerde", VLLM, [
            "vLLM API>GPU|bellek iste|",
            "GPU>vLLM API|!CUDA out of memory|Kart boş değil.",
        ], "Dün açılan sunucu bugün açılmıyor.", "Masaüstü ya da başka bir model belleği kullanıyor.",
            "Kim kullanıyor bak; kapat ya da oranı düşür.", "nvidia-smi"),
    ],
    9: [
        case("Normal istek", GW, [
            "Kullanıcı>Gateway|POST /ask|",
            "Gateway>model-a|generate|stable rota.",
            "model-a>Gateway|cevap|",
            "Gateway>Kullanıcı|cevap + rota|",
            "Prometheus>Gateway|GET /metrics|Prometheus kendisi çeker: sayaç, süre, token.",
        ]),
        case("model-a kapalı", GW, [
            "Kullanıcı>Gateway|POST /ask|",
            "Gateway>model-a|!hata|",
            "Gateway>model-b|yedek model|",
            "model-b>Gateway|cevap|",
            "Gateway>Kullanıcı|cevap (fallback)|Kullanıcı kesinti görmez.",
            "Prometheus>Gateway|metrik çeker: hata arttı|ModelErrors uyarısı tetiklenir.",
        ], "Cevaplar geliyor ama rota “fallback”.", "Birincil model sunucusu erişilemez.",
            "Uyarıyı izle, model-a'yı aç, rotanın stable'a döndüğünü doğrula.",
            "docker compose start model-a\n./yuk.py 5"),
        case("İki model de kapalı", GW, [
            "Kullanıcı>Gateway|POST /ask|",
            "Gateway>model-a|!hata|",
            "Gateway>model-b|!hata|",
            "Gateway>Kullanıcı|!503 no model available|",
        ], "503.", "Yedek de gitti.", "Modelleri aç; yedeği ayrı makinede tutmayı düşün.", "docker compose up -d"),
        case("Model sunucusu çöküyor", "model-a,Ortak volume,model-b", [
            "model-a>Ortak volume|ilk açılış: anahtar yaz|",
            "model-b>Ortak volume|!aynı anda yaz|Boş volume'da iki sunucu çakıştı.",
        ], "İlk kurulumda model-a düşüyor.", "Aynı boş volume'a aynı anda ilk yazım. Kurarken gördük.",
            "Önce birini başlat, hazır olunca diğerini.", "docker compose up -d model-a\ndocker compose up -d"),
    ],
    10: [
        case("Güvenli yayın", REL, [
            "Sen>kapi.py|yeni model testi|",
            "kapi.py>Canary model|sabit sorular|",
            "Canary model>kapi.py|cevaplar|",
            "kapi.py>Sen|PASS|",
            "Sen>routes.json|canary %25|Yayın bir dosya değişikliği.",
            "Gateway>routes.json|her istekte oku|",
            "Gateway>Canary model|isteklerin bir kısmı|Metrikler temizse terfi (promote).",
        ]),
        case("Kapı bozuk sürümü durdurur", REL, [
            "Sen>kapi.py|bozuk sürüm|",
            "kapi.py>Canary model|!cevap yok|",
            "kapi.py>Sen|!FAIL|Kullanıcıya hiç ulaşmaz.",
        ], "Kapı FAIL.", "Model adı yanlış ya da cevap beklentiyi karşılamıyor.", "Yayınlama; sürümü düzelt.", "./yayin.py status"),
        case("Kapısız yayın ve geri alma", REL, [
            "Sen>routes.json|bozuk canary|",
            "Gateway>Canary model|!hata|Yedek devreye girer.",
            "Sen>routes.json|rollback|Önceki dosya geri yüklenir.",
            "Gateway>routes.json|sonraki istek|Yeniden başlatma gerekmez.",
        ], "fallback sayısı yükseldi.", "Canary bozuk.", "Geri al, sonra nedenini araştır.", "./yayin.py rollback"),
    ],
    11: [
        case("Deploy", K8S, [
            "kubectl>K3s API|apply deployment|İstenen durum yazılır: 2 kopya.",
            "K3s API>Node|pod'ları aç|Scheduler yer seçer.",
            "Node>Nexus|imajı çek|Özel registry.",
            "Nexus>Node|imaj|",
            "Node>K3s API|Ready|Servis trafiği yalnız hazır pod'lara gider.",
        ]),
        case("ImagePullBackOff", K8S, [
            "kubectl>K3s API|yeni sürüm|",
            "K3s API>Node|yeni pod|",
            "Node>Nexus|!olmayan etiket|",
            "Nexus>Node|!not found|Artan aralıklarla yeniden dener.",
            "Node>K3s API|eski pod'lar çalışıyor|Rolling update sayesinde kesinti yok.",
        ], "Pod durumu ImagePullBackOff.", "Etiket yanlış, registry kapalı ya da yetki yok.",
            "describe ile mesajı oku, geri al.",
            "docker compose exec k3s kubectl describe pod | tail -20\ndocker compose exec k3s kubectl rollout undo deployment/api"),
        case("Eski sürüm cevap veriyor", "İstemci,Servis,Eski pod,Yeni pod", [
            "İstemci>Servis|istek|rollout henüz bitti.",
            "Servis>Eski pod|hâlâ kapanıyor|",
            "Eski pod>İstemci|v1|",
            "Servis>Yeni pod|birkaç saniye sonra|",
            "Yeni pod>İstemci|v2|",
        ], "Güncellemeden hemen sonra eski cevap.", "Kapanmakta olan pod birkaç saniye daha trafik alabiliyor. Testte gördük.",
            "Biraz bekle; üretimde readiness ve preStop ayarla."),
    ],
    12: [
        case("Olay yönetimi döngüsü", "Uyarı,Sen,Sistem,Ekip", [
            "Uyarı>Sen|ModelErrors|Fark et.",
            "Sen>Sistem|etki nedir?|Kullanıcı ne görüyor?",
            "Sistem>Sen|metrik + log|Teşhis.",
            "Sen>Ekip|durum mesajı|Ne biliyorum, ne yapıyorum, sonraki güncelleme.",
            "Sen>Sistem|geçici çözüm|Önce servisi geri getir, kök neden sonra.",
            "Sen>Ekip|rapor|Suçlamasız olay raporu.",
        ]),
        case("Tatbikat: birincil kapalı", GW, [
            "Kullanıcı>Gateway|istek|",
            "Gateway>model-a|!kapalı|",
            "Gateway>model-b|yedek|",
            "Gateway>Kullanıcı|cevap|Sessiz arıza: yalnız metrikte görünür.",
        ], "Rota hep fallback.", "model-a durmuş.", "model-a'yı başlat.", "./tatbikat.sh bitir"),
        case("Tatbikat: yedek kapalı", GW, [
            "Gateway>model-b|!kapalı|Kimse fark etmez.",
            "Kullanıcı>Gateway|istek|",
            "Gateway>model-a|normal|Güvenlik ağı yok.",
        ], "Kullanıcı hiçbir şey görmez.", "Yedek durmuş.", "Yedeğin sağlığını ayrıca izle.", "./tatbikat.sh bitir"),
        case("Tatbikat: gateway kapalı", GW, [
            "Kullanıcı>Gateway|!istek|",
            "Gateway>Kullanıcı|!bağlantı yok|Tam kesinti.",
            "Prometheus>Gateway|!hedef down|",
        ], "Hiç cevap yok.", "Tek giriş noktası durmuş.", "Gateway'i aç; üretimde iki kopya çalıştır.",
            "docker compose ps   # day09-observability klasöründe"),
    ],
}
