#!/usr/bin/env python3
"""Build the course pages: one shared template around src/gunN.html. Run: python3 docs/build.py"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import flowlib  # noqa: E402
from algos import TEXT  # noqa: E402
from flows import FLOWS  # noqa: E402
from roadmap import AREAS, area_of  # noqa: E402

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


def document(title, nav, main, extra=""):
    return ('<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<title>{title}</title><link rel="stylesheet" href="style.css"></head><body>\n'
            f'<nav>{nav}</nav>\n<main>\n{main}</main>\n<script src="app.js"></script>{extra}</body></html>\n')


def day_links(ready, current=0):
    groups = "".join(
        f'<b>{area["title"]}</b>' + "".join(
            f'<a href="{page_name(d)}" data-done-mark="gun{d}"{" class=\'here\'" if d == current else ""}>{d}. {DAYS[d - 1]}</a>'
            for d in area["days"] if d in ready)
        for area in AREAS)
    return ('<a class="brand" href="index.html">Veri ve LLMOps</a>'
            '<a href="index.html">Yol haritası</a><a href="algoritmalar.html">Algoritma laboratuvarı</a>' + groups)


def done_button(item, label="Tamamladım"):
    return f'<button type="button" class="done ghost" data-done="{item}" aria-pressed="false">{label}</button>'


def home(ready):
    leads = {}
    for n in ready:
        body = (DOCS / "src" / f"gun{n}.html").read_text()
        lead = re.search(r'<section id="ozet">.*?<p>(.*?)</p>', body, re.S)
        text = re.sub(r"<[^>]+>", "", lead.group(1)) if lead else ""
        leads[n] = text if len(text) <= 130 else text[:127].rsplit(" ", 1)[0] + "…"

    def tile(item, kind, href, title, text):
        return (f'<div class="card tile" data-done-mark="{item}"><a href="{href}"><small>{kind}</small><b>{title}</b>'
                f'<small>{text}</small></a>{done_button(item)}</div>')

    stages = ""
    for i, area in enumerate(AREAS, 1):
        tiles = "".join(tile(f"gun{n}", f"{n}. gün · kendi bilgisayarında", page_name(n), DAYS[n - 1], leads[n])
                        for n in area["days"] if n in ready)
        tiles += "".join(tile(f"algo-{key}", "algoritma · tarayıcıda", f"algoritmalar.html#{key}", title, TEXT[key][0])
                         for key, title in area["algos"])
        tiles += "".join(f'<div class="card tile planned"><small>planlanıyor</small><b>{title}</b></div>' for title in area["planned"])
        stages += (f'<section id="{area["id"]}" class="stage-area" data-area><span class="step">{i}</span><h2>{area["title"]}</h2>'
                   f'<p>{area["goal"]}</p><div class="progress"><b><i></i></b><span></span></div><div class="grid">{tiles}</div></section>\n')
    main = ('<section id="ozet"><h1>Veri platformu ve LLMOps yol haritası</h1>\n'
            '<p>Beş alan, sırayla. Algoritmaları hemen tarayıcıda dene; sistemleri kendi bilgisayarında Docker ile '
            'ayağa kaldır, boz ve düzelt. İlerlemen yalnız bu tarayıcıda saklanır, üyelik yok.</p>\n'
            '<div class="progress total"><b><i></i></b><span></span></div>\n'
            f'<div class="chips"><a class="chip" href="#veri">Başla</a><a class="chip" href="algoritmalar.html">Algoritma laboratuvarı</a>'
            f'<a class="chip" href="{REPO}">GitHub deposu</a><a class="chip" href="{STATUS_PAGE}">Sunucudaki lab durumu</a></div>\n'
            '<p><small>Gün adımları için Docker ve temel terminal bilgisi yeterli. 8. gün NVIDIA GPU ister.</small></p></section>\n' + stages)
    nav = ('<a class="brand" href="index.html">Veri ve LLMOps</a><a href="algoritmalar.html">Algoritma laboratuvarı</a><b>Alanlar</b>'
           + "".join(f'<a href="#{a["id"]}">{i}. {a["title"]}</a>' for i, a in enumerate(AREAS, 1))
           + "<b>İlk adım</b>" + f'<a href="{page_name(1)}">1. gün: {DAYS[0]}</a>')
    (DOCS / "index.html").write_text(document("Veri platformu ve LLMOps yol haritası", nav, main))


def algorithms():
    nav = '<a class="brand" href="index.html">Veri ve LLMOps</a><a href="index.html">Yol haritası</a>'
    main = ('<section id="ozet"><h1>Algoritma laboratuvarı</h1><p>Sistemlerin içindeki fikirler, tarayıcında çalışır: '
            'kurulum yok, sunucuya hiçbir şey gönderilmez. Sürgüleri oynat, sonucu izle.</p></section>\n')
    for area in AREAS:
        nav += f'<b>{area["title"]}</b>' + "".join(f'<a href="#{k}" data-done-mark="algo-{k}">{t}</a>' for k, t in area["algos"])
        for key, title in area["algos"]:
            what, where, task = TEXT[key]
            days = " ".join(f'<a class="chip" href="{page_name(n)}">{n}. gün: {DAYS[n - 1]}</a>' for n in area["days"])
            main += (f'<section id="{key}"><h2>{title}</h2><p>{what}</p><div class="algo" data-algo="{key}"></div>'
                     f'<p><b>Gerçek sistemde:</b> {where}</p><p><b>Dene:</b> {task}</p>'
                     f'<div class="chips">{days}</div>{done_button("algo-" + key)}</section>\n')
    (DOCS / "algoritmalar.html").write_text(document("Algoritma laboratuvarı", nav, main, '<script src="algo.js"></script>'))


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
        area = area_of(n)
        chips = chips.replace('<div class="chips">', f'<div class="chips"><a class="chip" href="index.html#{area["id"]}">Alan: {area["title"]}</a>'
                              + "".join(f'<a class="chip" href="algoritmalar.html#{k}">Algoritma: {t}</a>' for k, t in area["algos"]))
        body = body.replace("</section>", chips + done_button(f"gun{n}", "Bu günü tamamladım") + "</section>", 1)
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
    algorithms()
    print("built", ready)


if __name__ == "__main__":
    build()
