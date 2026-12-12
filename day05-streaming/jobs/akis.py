"""Read orders from Kafka, write them to HDFS as Parquet. The checkpoint remembers the offsets."""
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("akis").getOrCreate()
spark.sparkContext.setLogLevel("WARN")

orders = (spark.readStream.format("kafka")
          .option("kafka.bootstrap.servers", "kafka:9092")
          .option("subscribe", "olaylar")
          .option("startingOffsets", "earliest")
          .load()
          .select(F.col("value").cast("string").alias("value"), "timestamp"))

(orders.writeStream.format("parquet")
    .option("path", "hdfs://namenode:8020/akis/veri")
    .option("checkpointLocation", "hdfs://namenode:8020/akis/checkpoint")
    .trigger(processingTime="3 seconds")
    .start()
    .awaitTermination())
