# 3. gün: Spark

1. günün HDFS'i üzerine Spark 3.5.3 standalone küme: 1 master, 2 worker, History Server.

```bash
./proof.sh              # kümeyi açar, jobs/satis.py işini çalıştırır, Parquet çıktısını HDFS'e yazar
docker compose down -v
```

Arayüzler: küme http://localhost:8081, History Server http://localhost:18080

Adım adım anlatım: https://betaisyn5243.github.io/hadoop-egitim/gun3.html
