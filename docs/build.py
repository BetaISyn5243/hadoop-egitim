#!/usr/bin/env python3
"""Build the course pages: one shared template around src/gunN.html. Run: python3 docs/build.py"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import flowlib  # noqa: E402
from flows import FLOWS  # noqa: E402

DOCS = Path(__file__).resolve().parent
DAYS = ["HDFS ve YARN", "Hive ve Trino", "Spark", "Kafka", "Streaming ve NiFi", "Airflow", "Milvus",
        "GPU ve model sunumu", "Prometheus ve Grafana", "LLMOps", "Kubernetes ve Nexus", "Olay yönetimi"]
# Every day has the same skeleton. Steps are a1, a2, ...
UNDERSTAND = ["kavram", "sistem", "akis", "ekran", "sim"]
REQUIRED = ["ozet", *UNDERSTAND, "hazirlik", "a1", "sorun", "soru"]


REPO = "https://github.com/BetaISyn5243/hadoop-egitim"
STATUS_PAGE = "https://lab.batuhanturgut.com"
FOLDERS = ["day01-hadoop", "day02-hive-trino", "day03-spark", "day04-kafka", "day05-streaming", "day06-airflow",
           "day07-milvus", "day08-serving", "day09-observability", "day10-llmops", "day11-kubernetes", "day12-incidents"]


def page_name(n):
    return f"gun{n}.html"


def document(title, nav, main):
    return ('<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<title>{title}</title><link rel="stylesheet" href="style.css"></head><body>\n'
            f'<nav>{nav}</nav>\n<main>\n{main}</main>\n<script src="app.js"></script></body></html>\n')


def day_links(ready, current=0):
    return ('<a class="brand" href="index.html">Hadoop ve LLMOps</a><b>Günler</b>'
            + "".join(f'<a href="{page_name(d)}"{" class=\'here\'" if d == current else ""}>{d}. {DAYS[d - 1]}</a>'
                      for d in ready))


def home(ready):
    leads = {}
    for n in ready:
        body = (DOCS / "src" / f"gun{n}.html").read_text()
        lead = re.search(r'<section id="ozet">.*?<p>(.*?)</p>', body, re.S)
        text = re.sub(r"<[^>]+>", "", lead.group(1)) if lead else ""
        leads[n] = text if len(text) <= 130 else text[:127].rsplit(" ", 1)[0] + "…"
    tiles = "".join(f'<a class="card tile" href="{page_name(n)}"><small>{n}. gün</small><b>{DAYS[n - 1]}</b>'
                    f'<small>{leads[n]}</small></a>' for n in ready)
    main = ('<section id="ozet"><h1>Hadoop, Spark ve LLMOps: 12 günlük uygulamalı kurs</h1>\n'
            '<p>Her gün bir sistemi kendi bilgisayarında ayağa kaldırır, isteğin içinde nasıl gidip geldiğini '
            'izler, bilerek bozar ve düzeltirsin.</p>\n'
            f'<div class="chips"><a class="chip" href="{REPO}">GitHub deposu</a>'
            f'<a class="chip" href="{STATUS_PAGE}">Sunucudaki lab durumu</a>'
            f'<a class="chip" href="gun1.html">1. günden başla</a></div></section>\n'
            f'<section id="gunler"><h2>Günler</h2><div class="grid">{tiles}</div></section>\n')
    (DOCS / "index.html").write_text(document("Hadoop ve LLMOps kursu", day_links(ready), main))


def build():
    ready = [n for n in range(1, len(DAYS) + 1) if (DOCS / "src" / f"gun{n}.html").exists()]
    for n in ready:
        body = (DOCS / "src" / f"gun{n}.html").read_text()
        ids = re.findall(r'<section id="(\w+)"', body)
        missing = [i for i in REQUIRED if i not in ids]
        assert not missing, f"gun{n}: missing sections {missing}"
        player, cases = flowlib.sections(FLOWS[n])
        chips = (f'<div class="chips"><a class="chip" href="#istek">İstek akışı</a><a class="chip" href="#vaka">Vakalar</a>'
                 f'<a class="chip" href="{REPO}/tree/main/{FOLDERS[n - 1]}">Lab dosyaları</a>'
                 f'<a class="chip" href="{STATUS_PAGE}">Lab durumu</a></div>')
        body = body.replace("</section>", chips + "</section>", 1)
        body = body.replace('<section id="ekran">', player + '<section id="ekran">')
        body = body.replace('<section id="soru">', cases + '<section id="soru">')
        titles = dict(re.findall(r'<section id="(\w+)"><h2>(.*?)</h2>', body))
        titles.update(istek="İstek akışı", vaka="Vakalar ve çözümler")
        links = lambda keys: "".join(f'<a href="#{k}">{titles[k]}</a>' for k in keys)
        steps = [i for i in ids if i == "hazirlik" or re.fullmatch(r"a\d+", i)]
        nav = (day_links(ready, n) + "<b>Anla</b>" + links(["kavram", "sistem", "akis", "istek", "ekran", "sim"])
               + "<b>Yap</b>" + links(steps + ["sorun"]) + "<b>Sına</b>" + links(["vaka", "soru"]))
        pager = ('<div class="pager">'
                 + (f'<a class="btn ghost" href="{page_name(n - 1)}">‹ {n - 1}. {DAYS[n - 2]}</a>' if n > 1
                    else '<a class="btn ghost" href="index.html">‹ Ana sayfa</a>')
                 + (f'<a class="btn" href="{page_name(n + 1)}">{n + 1}. {DAYS[n]} ›</a>' if n < len(ready) else "")
                 + "</div>")
        (DOCS / page_name(n)).write_text(document(f"Gün {n}: {DAYS[n - 1]}", nav, body + pager))
    home(ready)
    print("built", ready)


if __name__ == "__main__":
    build()
