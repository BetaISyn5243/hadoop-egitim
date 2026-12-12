"""Read, join, aggregate, write Parquet. City 0 gets 80% of the rows on purpose (data skew)."""
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("satis").getOrCreate()
spark.sparkContext.setLogLevel("WARN")

sales = spark.range(0, 5_000_000, numPartitions=8).select(
    F.col("id"),
    F.when(F.col("id") % 10 < 8, 0).otherwise(F.col("id") % 4 + 1).alias("city_id"),
    (F.col("id") % 100 + 1).alias("amount"),
)
cities = spark.createDataFrame(
    [(0, "Istanbul"), (1, "Ankara"), (2, "Izmir"), (3, "Bursa"), (4, "Konya")], ["city_id", "city"]
)

# Transformations only build a plan; nothing runs until an action.
result = sales.join(F.broadcast(cities), "city_id").groupBy("city").agg(
    F.count("*").alias("orders"), F.sum("amount").alias("revenue")
)

print("--- Plan with a broadcast join (small table is copied to every executor)")
result.explain()
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", -1)
print("--- Plan without broadcast (both sides are shuffled by city_id)")
sales.join(cities, "city_id").explain()

result.orderBy(F.desc("revenue")).show()

print("--- Rows per partition when partitioned by city_id (skew)")
sales.repartition(8, "city_id").groupBy(F.spark_partition_id().alias("partition")).count().orderBy("partition").show()
result.write.mode("overwrite").parquet("hdfs://namenode:8020/spark-out/city_revenue")
spark.stop()
