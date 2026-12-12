from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("say").getOrCreate()
spark.sparkContext.setLogLevel("ERROR")
df = spark.read.parquet("hdfs://namenode:8020/akis/veri")
print(f"ROWS total={df.count()} distinct={df.select('value').distinct().count()}")
spark.stop()
