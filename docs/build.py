#!/usr/bin/env python3
"""Build the course pages: one shared template around src/gunN.html. Run: python3 docs/build.py"""
import html
import json
import re
import string
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import flowlib  # noqa: E402
from algos import TEXT  # noqa: E402
from flows import FLOWS  # noqa: E402
from roadmap import AREAS, area_of  # noqa: E402
from tracks import TRACKS  # noqa: E402

DOCS = Path(__file__).resolve().parent
DAYS = ["HDFS ve YARN", "Hive ve Trino", "Spark", "Kafka", "Streaming ve NiFi", "Airflow", "Milvus",
        "GPU ve model sunumu", "Prometheus ve Grafana", "LLMOps", "Kubernetes ve Nexus", "Olay yönetimi"]
# Every day has the same skeleton. Steps are a1, a2, ...
UNDERSTAND = ["kavram", "sistem", "akis", "ekran", "sim"]
REQUIRED = ["ozet", *UNDERSTAND, "hazirlik", "a1", "sorun", "soru"]


REPO = "https://github.com/BetaISyn5243/hadoop-egitim"
STATUS_PAGE = "https://lab.batuhanturgut.com"
LETTERS = string.ascii_uppercase  # one per track
FOLDERS = ["day01-hadoop", "day02-hive-trino", "day03-spark", "day04-kafka", "day05-streaming", "day06-airflow",
           "day07-milvus", "day08-serving", "day09-observability", "day10-llmops", "day11-kubernetes", "day12-incidents"]


def page_name(n):
    return f"gun{n}.html"


# Letters for the independent tracks, in TRACKS order.
SITE = "https://egitim.batuhanturgut.com/"
SITE_NAME = "Açık eğitim"
AUTHOR = {"@type": "Person", "name": "Batuhan Turgut", "url": "https://batuhanturgut.com"}
# Every written page, for sitemap.xml and llms.txt: slug -> (title, description)
PAGES = {}


def summary(markup, limit=160):
    """Plain text of a page fragment, cut at a word boundary."""
    text = " ".join(html.unescape(re.sub(r"<[^>]+>", "", markup)).split())
    return text if len(text) <= limit else text[:limit - 1].rsplit(" ", 1)[0].rstrip(",:;") + "…"


def first_paragraph(body):
    found = re.search(r"<p\b[^>]*>(.*?)</p>", body, re.S)
    return summary(found.group(1)) if found else SITE_NAME


def sized(match):
    """Reserve the space of a screenshot before it loads (PNG size is in the IHDR chunk)."""
    width, height = struct.unpack(">II", (DOCS / match.group(1)).read_bytes()[16:24])
    return f'<img src="{match.group(1)}" width="{width}" height="{height}" loading="lazy" decoding="async"'


def head(slug, title, description):
    url = SITE + ("" if slug == "index.html" else slug)
    full = title if slug == "index.html" else f"{title} | {SITE_NAME}"
    site = {"@type": "WebSite", "name": SITE_NAME, "url": SITE, "inLanguage": "tr"}
    data = ({**site, "description": description, "author": AUTHOR} if slug == "index.html" else
            {"@type": "LearningResource", "name": title, "description": description, "url": url,
             "inLanguage": "tr", "isAccessibleForFree": True, "author": AUTHOR, "isPartOf": site})
    ld = json.dumps({"@context": "https://schema.org", **data}, ensure_ascii=False).replace("<", "\\u003c")
    attr = lambda value: html.escape(value, quote=True)
    return (f'<title>{full}</title>\n'
            f'<meta name="description" content="{attr(description)}">\n'
            f'<link rel="canonical" href="{url}">\n'
            f'<meta property="og:type" content="website"><meta property="og:locale" content="tr_TR">'
            f'<meta property="og:site_name" content="{SITE_NAME}">\n'
            f'<meta property="og:title" content="{attr(full)}">\n'
            f'<meta property="og:description" content="{attr(description)}">\n'
            f'<meta property="og:url" content="{url}"><meta name="twitter:card" content="summary">\n'
            f'<script type="application/ld+json">{ld}</script>\n')


def shell(meta, nav, main, extra=""):
    return ('<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="color-scheme" content="dark light">\n'
            f'{meta}<link rel="icon" href="favicon.svg" type="image/svg+xml">'
            '<link rel="stylesheet" href="style.css"></head><body>\n'
            f'<nav>{nav}</nav>\n<main>\n{main}</main>\n<script src="app.js"></script>{extra}</body></html>\n')


def write_page(slug, title, description, nav, main, extra=""):
    PAGES[slug] = (title, description)
    main = re.sub(r'<img src="(img/[^"]+\.png)"', sized, main)
    (DOCS / slug).write_text(shell(head(slug, title, description), nav, main, extra))


def discovery():
    """robots.txt, sitemap.xml, llms.txt and the 404 page."""
    url = lambda slug: SITE + ("" if slug == "index.html" else slug)
    (DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n")
    (DOCS / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<url><loc>{url(slug)}</loc></url>\n" for slug in PAGES) + "</urlset>\n")
    links = lambda slugs: "".join(f"- [{PAGES[s][0]}]({url(s)}): {PAGES[s][1]}\n" for s in slugs if s in PAGES)
    text = (f"# {SITE_NAME}\n\n> Türkçe, açık kaynak veri platformu ve LLM operasyonu eğitimi. "
            f"Günler Docker ile kendi bilgisayarında, algoritma ve yol dersleri tarayıcıda çalışır. Kaynak: {REPO}\n\n"
            "## Başlangıç\n\n" + links(["index.html", "algoritmalar.html"])
            + "\n## Veri platformu ve LLMOps\n\n" + links([page_name(n) for n in range(1, len(DAYS) + 1)]))
    for track in TRACKS:
        text += f"\n## {track['title']}\n\n" + links([f"{track['id']}-{n}.html" for n in range(1, len(track["lessons"]) + 1)])
    (DOCS / "llms.txt").write_text(text)
    missing = ('<section id="ozet"><h1>Sayfa bulunamadı</h1><p>Aradığın adres yok ya da taşınmış.</p>'
               '<div class="chips"><a class="chip" href="index.html">Yol haritasına dön</a></div></section>\n')
    meta = '<base href="/"><title>Sayfa bulunamadı | Açık eğitim</title>\n<meta name="robots" content="noindex">\n'
    (DOCS / "404.html").write_text(shell(meta, '<a class="brand" href="index.html">Açık eğitim</a>', missing))


def day_links(ready, current=0, on_page=""):
    groups = "".join(
        f'<b>{area["title"]}</b>' + "".join(
            f'<a href="{page_name(d)}" data-done-mark="gun{d}"{" class=\'here\'" if d == current else ""}>{d}. {DAYS[d - 1]}</a>'
            for d in area["days"] if d in ready)
        for area in AREAS)
    return ('<a class="brand" href="index.html">Açık eğitim</a>'
            '<a href="index.html">Yol haritası</a><a href="algoritmalar.html">Algoritma laboratuvarı</a>' + on_page + groups)


def crumb(*parts):
    """Breadcrumb above the page title: (text, href or None) pairs."""
    items = "".join(f'<a href="{href}">{text}</a>' if href else f"<span>{text}</span>" for text, href in parts)
    return f'<div class="crumb">{items}</div>'


def add_crumb(body, *parts):
    return body.replace('<section id="ozet">', '<section id="ozet">' + crumb(*parts), 1)


def pager(previous, following):
    """Previous and next page links: (label, title, href) or None."""
    link = lambda item: (f'<a class="btn ghost" href="{item[2]}"><small>{item[0]}</small>{item[1]}</a>' if item else "")
    return f'<div class="pager">{link(previous)}{link(following)}</div>'


def toc(groups):
    """The "on this page" list. It stays inside <nav> so app.js can highlight the current section."""
    return f'<div class="toc">{groups}</div>'


LESSON_SECTIONS = ["ozet", "kavram", "lab", "dene", "soru"]


def lesson_path(track, n):
    return DOCS / "src" / "tracks" / f"{track['id']}-{n}.html"


def track_links(track):
    return "".join(
        f'<a href="{track["id"]}-{n}.html" data-done-mark="{track["id"]}-{n}">{n}. {title}</a>' if lesson_path(track, n).exists()
        else f'<span class="soon">{n}. {title}</span>' for n, (title, _) in enumerate(track["lessons"], 1))


def lessons():
    for track in TRACKS:
        written = [n for n in range(1, len(track["lessons"]) + 1) if lesson_path(track, n).exists()]
        link = lambda label, m: (label, f'{m}. {track["lessons"][m - 1][0]}', f'{track["id"]}-{m}.html')
        for n, (title, goal) in enumerate(track["lessons"], 1):
            source = lesson_path(track, n)
            if not source.exists():
                continue
            body = source.read_text()
            ids = re.findall(r'<section id="(\w+)"', body)
            assert ids == LESSON_SECTIONS, f"{source.name}: sections {ids}"
            item = f"{track['id']}-{n}"
            body = body.replace("</section>", done_button(item, "Bu dersi tamamladım") + "</section>", 1)
            body = add_crumb(body, (track["title"], f"index.html#{track['id']}"), (f"Ders {n} / {len(track['lessons'])}", None))
            titles = dict(re.findall(r'<section id="(\w+)"><h2>(.*?)</h2>', body))
            nav = ('<a class="brand" href="index.html">Açık eğitim</a><a href="index.html">Yol haritası</a>'
                   + toc("<b>Bu sayfada</b>" + "".join(f'<a href="#{k}">{v}</a>' for k, v in titles.items()))
                   + f'<b>{track["title"]}</b>' + track_links(track).replace(f'href="{item}.html"', f'href="{item}.html" class="here"'))
            previous = [m for m in written if m < n]
            following = [m for m in written if m > n]
            body += pager(link("‹ Önceki ders", previous[-1]) if previous else ("‹ Yol haritası", track["title"], f"index.html#{track['id']}"),
                          link("Sonraki ders ›", following[0]) if following else None)
            write_page(f"{item}.html", title, summary(f"{goal} {track['title']} yolu, ders {n}."), nav, body,
                       '<script src="algo.js"></script>'
                       + (f'<script src="lab-{track["id"]}.js"></script>' if (DOCS / f"lab-{track['id']}.js").exists() else ""))


def track_stages():
    stages = ""
    for i, track in enumerate(TRACKS, 1):
        tiles = ""
        for n, (title, goal) in enumerate(track["lessons"], 1):
            item = f"{track['id']}-{n}"
            if lesson_path(track, n).exists():
                tiles += (f'<div class="card tile" data-done-mark="{item}"><a href="{item}.html"><small>ders {n} · tarayıcıda</small>'
                          f'<b>{title}</b><small>{goal}</small></a>{done_button(item)}</div>')
            else:
                tiles += f'<div class="card tile planned"><small>ders {n} · planlanıyor</small><b>{title}</b><small>{goal}</small></div>'
        stages += (f'<section id="{track["id"]}" class="stage-area" data-area><span class="step">{LETTERS[i - 1]}</span><h2>{track["title"]}</h2>'
                   f'<p>{track["goal"]}</p><div class="progress"><b><i></i></b><span></span></div><div class="grid">{tiles}</div></section>\n')
    return stages


def done_button(item, label="Tamamladım"):
    return f'<button type="button" class="done ghost" data-done="{item}" aria-pressed="false">{label}</button>'


def home(ready):
    leads = {}
    for n in ready:
        body = (DOCS / "src" / f"gun{n}.html").read_text()
        intro = re.search(r'<section id="ozet">.*?</section>', body, re.S)
        lead = re.search(r"<p\b[^>]*>(.*?)</p>", intro.group(0), re.S) if intro else None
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
    def path(mark, href, title, text):
        return f'<a class="path" href="#{href}"><span class="step">{mark}</span><b>{title}</b><small>{text}</small></a>'

    area_paths = "".join(path(i, a["id"], a["title"], f'{len(a["days"])} gün · {len(a["algos"])} algoritma')
                         for i, a in enumerate(AREAS, 1))
    track_paths = "".join(path(LETTERS[i], t["id"], t["title"], f'{len(t["lessons"])} ders') for i, t in enumerate(TRACKS))
    main = ('<section id="ozet" class="hero"><h1>Açık eğitim: yol haritası</h1>\n'
            f'<p>Veri platformu ve LLMOps için sıralı bir yol (1–5) ve {len(TRACKS)} ek yol (A–{LETTERS[len(TRACKS) - 1]}). Algoritma ve yol dersleri tarayıcıda çalışır; '
            'sistemleri kendi bilgisayarında Docker ile kurar, bozar ve onarırsın. İlerleme yalnız bu tarayıcıda saklanır, üyelik yok.</p>\n'
            '<div class="progress total"><b><i></i></b><span></span></div>\n'
            f'<div class="label">Veri platformu ve LLMOps · sırayla</div><div class="paths">{area_paths}</div>\n'
            f'<div class="label">Ek yollar</div><div class="paths">{track_paths}</div>\n'
            '<div class="chips"><a class="chip" href="algoritmalar.html">Algoritma laboratuvarı</a>'
            f'<a class="chip" href="{REPO}">GitHub deposu</a><a class="chip" href="{STATUS_PAGE}">Sunucudaki lab durumu</a></div>\n'
            '<p><small>Gün adımları için Docker ve temel terminal bilgisi yeterli. 8. gün NVIDIA GPU ister.</small></p></section>\n' + stages + track_stages())
    nav = ('<a class="brand" href="index.html">Açık eğitim</a><a href="algoritmalar.html">Algoritma laboratuvarı</a><b>Veri ve LLMOps</b>'
           + "".join(f'<a href="#{a["id"]}">{i}. {a["title"]}</a>' for i, a in enumerate(AREAS, 1))
           + "<b>Diğer yollar</b>" + "".join(f'<a href="#{t["id"]}">{LETTERS[i]}. {t["title"]}</a>' for i, t in enumerate(TRACKS)))
    write_page("index.html", "Açık eğitim: yol haritası", first_paragraph(main), nav, main)


def algorithms():
    nav = '<a class="brand" href="index.html">Açık eğitim</a><a href="index.html">Yol haritası</a>'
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
    write_page("algoritmalar.html", "Algoritma laboratuvarı", first_paragraph(main), nav, main, '<script src="algo.js"></script>')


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
        chips = chips.replace('<div class="chips">', '<div class="chips">'
                              + "".join(f'<a class="chip" href="algoritmalar.html#{k}">Algoritma: {t}</a>' for k, t in area["algos"]))
        description = first_paragraph(body)
        body = body.replace("</section>", chips + done_button(f"gun{n}", "Bu günü tamamladım") + "</section>", 1)
        body = add_crumb(body, (area["title"], f"index.html#{area['id']}"), (f"Gün {n} / {len(DAYS)}", None))
        body = body.replace('<section id="ekran">', player + '<section id="ekran">')
        body = body.replace('<section id="soru">', cases + '<section id="soru">')
        titles = dict(re.findall(r'<section id="(\w+)"><h2>(.*?)</h2>', body))
        titles.update(istek="İstek akışı", vaka="Vakalar ve çözümler")
        links = lambda keys: "".join(f'<a href="#{k}">{titles[k]}</a>' for k in keys)
        steps = [i for i in ids if i == "hazirlik" or re.fullmatch(r"a\d+", i)]
        on_page = toc("<b>Anla</b>" + links(["kavram", "sistem", "akis", "istek", "ekran", "sim"])
                      + "<b>Yap</b>" + links(steps + ["sorun"]) + "<b>Sına</b>" + links(["vaka", "soru"]))
        nav = day_links(ready, n, on_page)
        body += pager(("‹ Önceki gün", f"{n - 1}. {DAYS[n - 2]}", page_name(n - 1)) if n > 1
                      else ("‹ Başlangıç", "Yol haritası", "index.html"),
                      ("Sonraki gün ›", f"{n + 1}. {DAYS[n]}", page_name(n + 1)) if n < len(ready) else None)
        write_page(page_name(n), f"Gün {n}: {DAYS[n - 1]}", description, nav, body)
    home(ready)
    algorithms()
    lessons()
    discovery()
    print("built", ready)


if __name__ == "__main__":
    build()
