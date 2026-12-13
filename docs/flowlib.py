"""Render flow and failure-case data into the two page sections."""
import html
import json


def e(text):
    return html.escape(text, quote=True)


def sections(cases):
    for c in cases:
        for _, label, _ in c["steps"]:
            assert label, c["name"]
        for edge, _, _ in c["steps"]:
            assert set(edge.split(">")) <= set(c["actors"]), f'{c["name"]}: unknown actor in {edge}'
    data = e(json.dumps(cases, ensure_ascii=False))
    player = ('<section id="istek"><h2>İstek nasıl gidip geliyor</h2>\n'
              '<p>Bir durum seç, “Oynat”a bas ya da adım adım ilerle. Kırmızı ok: başarısız çağrı.</p>\n'
              f'<div class="flow" data-flow="{data}"></div></section>\n')
    cards = []
    for c in cases:
        if not c["symptom"]:
            continue
        cmd = f'<pre><code>{e(c["cmd"])}</code></pre>' if c["cmd"] else ""
        cards.append(f'<div class="card case"><h3>{e(c["name"])}</h3>'
                     f'<dl><dt>Belirti</dt><dd>{e(c["symptom"])}</dd><dt>Neden</dt><dd>{e(c["cause"])}</dd>'
                     f'<dt>Çözüm</dt><dd>{e(c["fix"])}</dd></dl>{cmd}</div>')
    listing = f'<section id="vaka"><h2>Örnek vakalar ve çözümleri</h2>\n{"".join(cards)}</section>\n'
    return player, listing
