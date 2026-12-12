# 1. gün: HDFS ve YARN

1 NameNode, 2 DataNode, 1 ResourceManager, 1 NodeManager (Hadoop 3.3.6).

```bash
./proof.sh              # açar, HDFS'e yazar, YARN'da wordcount çalıştırır
docker compose down -v  # kapatır ve veriyi siler
```

Arayüzler: NameNode http://localhost:9870, YARN http://localhost:8088

Adım adım anlatım: https://betaisyn5243.github.io/hadoop-egitim/
