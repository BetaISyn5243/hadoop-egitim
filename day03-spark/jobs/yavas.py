"""A deliberately slow job, long enough to kill a worker while it runs."""
import time
from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("yavas").getOrCreate()
spark.sparkContext.setLogLevel("WARN")


def slow(x):
    time.sleep(5)
    return x


total = spark.sparkContext.parallelize(range(40), 40).map(slow).sum()
print(f"RESULT {total}")
spark.stop()
