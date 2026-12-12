"""Document ingestion for RAG: extract -> chunk -> load. One run per day, safe to repeat."""
from datetime import datetime, timedelta
from pathlib import Path
import json

from airflow.decorators import dag, task

DATA = Path("/opt/airflow/data")


@dag(schedule="@daily", start_date=datetime(2026, 12, 1), catchup=False,
     default_args={"retries": 2, "retry_delay": timedelta(seconds=10)})
def dokuman_hatti():
    @task
    def topla(ds: str) -> str:
        return f"{ds} tarihli politika metni. Iade suresi on dort gundur. " * 20

    @task
    def parcala(text: str, ds: str) -> list[str]:
        # Simulated outage: the first attempt for every day fails, the retry succeeds.
        marker = DATA / f"{ds}.denendi"
        if not marker.exists():
            marker.touch()
            raise RuntimeError("gecici hata: parcalama servisi yanit vermedi")
        words = text.split()
        return [" ".join(words[i:i + 40]) for i in range(0, len(words), 40)]

    @task
    def yukle(chunks: list[str], ds: str) -> None:
        # Idempotent: one file per logical date, overwritten on rerun (never appended).
        (DATA / f"index-{ds}.json").write_text(json.dumps(chunks))
        print(f"{ds}: {len(chunks)} parca yazildi")

    yukle(parcala(topla()))


dokuman_hatti()
