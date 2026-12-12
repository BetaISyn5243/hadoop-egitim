#!/usr/bin/env python3
"""Build the course pages: one shared template around src/gunN.html. Run: python3 docs/build.py"""
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent
DAYS = ["HDFS ve YARN", "Hive ve Trino", "Spark", "Kafka", "Streaming ve NiFi", "Airflow", "Milvus",
        "GPU ve model sunumu", "Prometheus ve Grafana", "LLMOps", "Kubernetes ve Nexus", "Olay yönetimi"]
# Every day has the same skeleton. Steps are a1, a2, ...
UNDERSTAND = ["kavram", "sistem", "akis", "ekran", "sim"]
REQUIRED = ["ozet", *UNDERSTAND, "hazirlik", "a1", "sorun", "soru"]


def page_name(n):
    return "index.html" if n == 1 else f"gun{n}.html"


def build():
    ready = [n for n in range(1, len(DAYS) + 1) if (DOCS / "src" / f"gun{n}.html").exists()]
    for n in ready:
        body = (DOCS / "src" / f"gun{n}.html").read_text()
        ids = re.findall(r'<section id="(\w+)"', body)
        missing = [i for i in REQUIRED if i not in ids]
        assert not missing, f"gun{n}: missing sections {missing}"
        titles = dict(re.findall(r'<section id="(\w+)"><h2>(.*?)</h2>', body))
        links = lambda keys: "".join(f'<a href="#{k}">{titles[k]}</a>' for k in keys)
        steps = [i for i in ids if i == "hazirlik" or re.fullmatch(r"a\d+", i)]
        nav = ("<b>Günler</b>" + "".join(f'<a href="{page_name(d)}">{d}. {DAYS[d - 1]}</a>' for d in ready)
               + "<b>Anla</b>" + links(UNDERSTAND) + "<b>Yap</b>" + links(steps + ["sorun"])
               + "<b>Sına</b>" + links(["soru"]))
        (DOCS / page_name(n)).write_text(
            '<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<title>Gün {n}: {DAYS[n - 1]}</title><link rel="stylesheet" href="style.css"></head><body>\n'
            f'<nav>{nav}</nav>\n<main>\n{body}</main>\n<script src="app.js"></script></body></html>\n')
    print("built", ready)


if __name__ == "__main__":
    build()
