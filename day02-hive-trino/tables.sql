-- External table: Hive only records where the files are. DROP keeps the files.
CREATE EXTERNAL TABLE IF NOT EXISTS satislar (id INT, sehir STRING, urun STRING, adet INT, fiyat INT)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ','
LOCATION 'hdfs://namenode:8020/veri/satislar';

-- Managed table, partitioned by city, stored as ORC.
CREATE TABLE IF NOT EXISTS satislar_orc (id INT, urun STRING, adet INT, fiyat INT)
PARTITIONED BY (sehir STRING) STORED AS ORC;

SET hive.exec.dynamic.partition.mode=nonstrict;
INSERT OVERWRITE TABLE satislar_orc PARTITION (sehir)
SELECT id, urun, adet, fiyat, sehir FROM satislar;
