document.querySelectorAll('pre:not(.out)').forEach(p => {
  const t = p.querySelector('code').textContent, b = document.createElement('button');
  b.textContent = 'kopyala';
  b.onclick = () => { navigator.clipboard.writeText(t); b.textContent = 'kopyalandı'; };
  p.appendChild(b);
});

// Failure simulators: <div data-sim="name"></div>. Click a box to stop or start it.
const SIMS = {
  hdfs: { nodes: ['DataNode 1', 'DataNode 2'], inside: ['A', 'B'],
    say: u => [ 'Hiç kopya erişilemiyor: okuma başarısız. Diskler sağlamsa düğümler açılınca veri döner.',
      'Eksik kopya: veri okunuyor ama bir arıza daha olursa erişilemez.', 'Sağlıklı: her bloğun 2 kopyası var.' ][u.filter(Boolean).length] },
  hive: { nodes: ['Metastore', 'HiveServer2', 'Trino', 'HDFS'],
    say: ([meta, hs2, trino, hdfs]) => !meta ? 'Metastore kapalı: motorlar tablo tanımını bulamaz. Dosyalar HDFS\'te durur.'
      : !hdfs ? 'HDFS kapalı: tablo tanımları görünür ama veri okunamaz.'
      : !hs2 && !trino ? 'İki sorgu motoru da kapalı: veri duruyor, sorgulayan yok.'
      : !hs2 ? 'Hive yok, Trino çalışır.' : !trino ? 'Trino yok, Hive çalışır.' : 'Sağlıklı: iki motor da aynı veriyi okur.' },
  spark: { nodes: ['Worker 1', 'Worker 2'], inside: ['görev', 'görev'],
    say: u => [ 'İşçi yok: iş kaynak bekler.', 'Tek işçi: kaybolan görevler burada yeniden çalışır, iş uzar ama biter.',
      'Sağlıklı: görevler iki işçiye dağılır.' ][u.filter(Boolean).length] },
  kafka: { nodes: ['Broker 1', 'Broker 2', 'Broker 3'], inside: ['kopya'],
    say: u => { const n = u.filter(Boolean).length; return n === 3 ? 'Sağlıklı: her partition 3 kopyalı.'
      : n === 2 ? 'ISR 2: yazma sürer (min.insync.replicas=2).' : 'Yazma durur: acks=all için yeterli kopya ve controller çoğunluğu yok.'; } },
  stream: { nodes: ['Kafka', 'Spark işi', 'HDFS'],
    say: ([k, s, h]) => !k ? 'Kafka kapalı: yeni olay alınamaz; iş bekler.' : !s ? 'İş kapalı: olaylar Kafka\'da birikir, açılınca checkpoint\'ten devam eder.'
      : !h ? 'HDFS kapalı: yazılamaz, iş hata verir. Offset ilerlemediği için veri Kafka\'da durur.' : 'Sağlıklı: olaylar dosyaya akıyor.' },
  airflow: { nodes: ['Scheduler', 'Task: topla', 'Task: parcala'],
    say: ([s, a, b]) => !s ? 'Scheduler kapalı: yeni görev başlamaz.' : !a ? 'topla başarısız: sonraki görevler upstream_failed olur.'
      : !b ? 'parcala başarısız: retry hakkı varsa bekleyip yeniden dener.' : 'Sağlıklı: görevler sırayla çalışır.' },
  vector: { nodes: ['Milvus', 'Postgres + pgvector'],
    say: ([m, p]) => !m && !p ? 'İki veritabanı da kapalı: arama yok, RAG cevap veremez.' : !m ? 'Milvus kapalı: onun koleksiyonlarında arama hata verir; veri diskte durur.'
      : !p ? 'Postgres kapalı: pgvector araması hata verir, Milvus çalışır.' : 'Sağlıklı: aynı vektörler iki yerde aranabilir.' },
  gateway: { nodes: ['model-a (stable)', 'model-b (yedek)'],
    say: ([a, b]) => a && b ? 'Sağlıklı: stable cevaplar.' : !a && b ? 'Yedek cevaplar; kullanıcı fark etmez ama uyarı tetiklenir.'
      : a ? 'Stable cevaplar ama yedek yok: bir arıza daha kesinti demek.' : 'İki model de kapalı: 503.' },
  release: { nodes: ['Kalite kapısı', 'Canary sağlıklı', 'Yedek model'],
    say: ([g, c, f]) => g && !c ? 'Kapı bozuk sürümü durdurur: kullanıcıya ulaşmaz.' : !g && !c && f ? 'Kapı yok: kullanıcılar canary\'ye düşer, yedek kurtarır. Rollback gerekir.'
      : !c && !f ? 'Kapı ve yedek yok: canary\'ye düşen istekler başarısız.' : !g ? 'Sürüm denetimsiz yayınlanıyor.' : 'Sağlıklı yayın: kapı, küçük yüzde, sonra terfi.' },
  serving: { nodes: ['GPU', 'Model belleği', 'KV cache yeri'],
    say: ([g, m, k]) => !g ? 'GPU yok: sunucu başlamaz.' : !m ? 'Model belleğe sığmıyor: CUDA out of memory.'
      : !k ? 'KV cache için yer yok: "No available memory for the cache blocks". gpu-memory-utilization artır ya da max-model-len düşür.' : 'Sağlıklı: istekler gruplanarak işlenir.' },
  k8s: { nodes: ['Pod 1', 'Pod 2', 'Nexus'],
    say: ([a, b, n]) => !a && !b ? 'Hiç pod yok: servis kesik. Deployment yenilerini açmaya çalışır.' + (n ? '' : ' Nexus da kapalı: imaj yeni node\'a çekilemez.')
      : !n ? 'Nexus kapalı: çalışan pod\'lar sürer, yeni imaj çekilemez.' : !a || !b ? 'Bir pod yeter; Deployment eksik olanı yeniden açar.' : 'Sağlıklı: iki pod trafik alır.' },
};
document.querySelectorAll('[data-sim]').forEach(root => {
  const sim = SIMS[root.dataset.sim], up = sim.nodes.map(() => true);
  const row = document.createElement('div'), note = document.createElement('div');
  row.style.textAlign = 'center'; note.className = 'card'; root.append(row, note);
  const draw = () => {
    row.innerHTML = '';
    sim.nodes.forEach((name, i) => {
      const e = document.createElement('button');
      e.className = 'node' + (up[i] ? '' : ' dead'); e.style.background = 'transparent'; e.style.color = 'inherit';
      const inside = (sim.inside || []).map(x => '<span class="blk">' + x + '</span>').join('');
      e.innerHTML = name + '<br>' + (up[i] ? inside || 'açık' : 'kapalı');
      e.onclick = () => { up[i] = !up[i]; draw(); };
      row.appendChild(e);
    });
    note.textContent = sim.say(up);
  };
  draw();
});

// Request flow player: a small sequence diagram drawn from the data in data-flow.
document.querySelectorAll('[data-flow]').forEach((root, id) => {
  const cases = JSON.parse(root.dataset.flow);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const tabs = el('div', 'chips'), stage = el('div', 'stage'), controls = el('div', 'controls'), say = el('div', 'card say'), count = el('span', 'count');
  let c = 0, step = 0, timer = null;
  const stop = () => { clearInterval(timer); timer = null; play.textContent = '▶ Oynat'; };
  const go = n => { const len = cases[c].steps.length; step = Math.max(0, Math.min(len - 1, n)); draw(); };
  const button = (label, fn, cls) => { const b = el('button', cls, label); b.type = 'button'; b.onclick = fn; controls.appendChild(b); return b; };
  const play = button('▶ Oynat', () => {
    if (timer) return stop();
    if (step === cases[c].steps.length - 1) go(0);
    play.textContent = '❚❚ Durdur';
    timer = setInterval(() => step === cases[c].steps.length - 1 ? stop() : go(step + 1), 2200);
  });
  button('‹ Geri', () => { stop(); go(step - 1); }, 'ghost');
  button('İleri ›', () => { stop(); go(step + 1); }, 'ghost');
  controls.appendChild(count);
  const node = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text) e.textContent = text; return e; };
  const draw = () => {
    const { actors, steps } = cases[c], W = 900, lane = W / actors.length, x = i => lane * i + lane / 2;
    const H = 70 + steps.length * 46;
    const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': cases[c].name });
    actors.forEach((a, i) => {
      svg.appendChild(node('line', { x1: x(i), y1: 44, x2: x(i), y2: H - 6, stroke: 'var(--line)', 'stroke-dasharray': '4 5' }));
      svg.appendChild(node('rect', { x: x(i) - Math.min(lane - 10, 160) / 2, y: 8, width: Math.min(lane - 10, 160), height: 34, rx: 9, fill: 'var(--bg)', stroke: 'var(--acc)' }));
      svg.appendChild(node('text', { x: x(i), y: 30, 'text-anchor': 'middle', fill: 'var(--ink)', 'font-size': 14, 'font-weight': 600 }, a));
    });
    steps.forEach(([edge, label], n) => {
      const [from, to] = edge.split('>').map(a => actors.indexOf(a)), bad = label.startsWith('!');
      const y = 82 + n * 46, color = bad ? 'var(--bad)' : n === step ? 'var(--acc)' : 'var(--mut)';
      const g = node('g', { opacity: n > step ? .18 : n === step ? 1 : .55, style: 'cursor:pointer' });
      const x1 = x(from), x2 = from === to ? x1 + 46 : x(to), dir = x2 > x1 ? 1 : -1;
      const path = from === to ? `M ${x1} ${y - 10} h 46 v 14 h -40` : `M ${x1} ${y} L ${x2 - dir * 9} ${y}`;
      g.appendChild(node('path', { d: path, fill: 'none', stroke: color, 'stroke-width': n === step ? 2.6 : 1.6, 'stroke-dasharray': bad ? '6 4' : 'none' }));
      const tip = from === to ? `M ${x1} ${y + 4} l 9 -5 v 10 z` : `M ${x2} ${y} l ${-dir * 10} -5 v 10 z`;
      g.appendChild(node('path', { d: tip, fill: color }));
      const mid = Math.max(90, Math.min(W - 90, (x1 + x2) / 2));
      g.appendChild(node('text', { x: mid, y: y - 14, 'text-anchor': 'middle', fill: bad ? 'var(--bad)' : 'var(--ink)', 'font-size': 13, stroke: 'var(--card)', 'stroke-width': 4, 'paint-order': 'stroke' }, `${n + 1}. ${label.replace(/^!/, '')}`));
      g.onclick = () => { stop(); go(n); };
      svg.appendChild(g);
    });
    stage.replaceChildren(svg);
    const [edge, label, text] = steps[step], [from, to] = edge.split('>');
    say.replaceChildren(el('b', '', `${from} → ${to}: ${label.replace(/^!/, '')}`), el('div', '', text || ''));
    count.textContent = `adım ${step + 1} / ${steps.length}`;
    [...tabs.children].forEach((b, i) => b.classList.toggle('on', i === c));
  };
  cases.forEach((k, i) => { const b = el('button', 'chip', k.name); b.type = 'button'; b.onclick = () => { stop(); c = i; step = 0; draw(); }; tabs.appendChild(b); });
  root.append(tabs, stage, controls, say);
  draw();
});

// Mobile menu and the current section highlight.
const nav = document.querySelector('nav');
if (nav) {
  const menu = document.createElement('button');
  menu.className = 'menu ghost'; menu.textContent = '☰ Menü';
  menu.onclick = () => nav.classList.toggle('open');
  nav.prepend(menu);
  nav.addEventListener('click', e => { if (e.target.tagName === 'A') nav.classList.remove('open'); });
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    nav.querySelectorAll('a.on').forEach(a => a.classList.remove('on'));
    nav.querySelector(`a[href="#${entry.target.id}"]`)?.classList.add('on');
  }), { rootMargin: '-10% 0px -80% 0px' });
  document.querySelectorAll('section[id]').forEach(s => seen.observe(s));
}

// Progress, kept only in this browser.
const DONE_KEY = 'ilerleme';
const readDone = () => { try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY)) || []); } catch { return new Set(); } };
const paintDone = () => {
  const done = readDone();
  document.querySelectorAll('[data-done-mark]').forEach(e => e.classList.toggle('is-done', done.has(e.dataset.doneMark)));
  document.querySelectorAll('[data-done]').forEach(b => {
    const on = done.has(b.dataset.done);
    b.setAttribute('aria-pressed', on);
    b.dataset.label ??= b.textContent;
    b.textContent = on ? '✓ Tamamlandı' : b.dataset.label;
  });
  const bar = (el, items) => {
    if (!el) return;
    const n = items.filter(i => done.has(i)).length;
    el.querySelector('i').style.width = `${items.length ? 100 * n / items.length : 0}%`;
    el.querySelector('span').textContent = `${n} / ${items.length}`;
  };
  const ids = root => [...root.querySelectorAll('[data-done]')].map(b => b.dataset.done);
  document.querySelectorAll('[data-area]').forEach(a => bar(a.querySelector('.progress'), ids(a)));
  bar(document.querySelector('.progress.total'), ids(document));
};
document.querySelectorAll('[data-done]').forEach(b => b.onclick = () => {
  const done = readDone();
  done.has(b.dataset.done) ? done.delete(b.dataset.done) : done.add(b.dataset.done);
  try { localStorage.setItem(DONE_KEY, JSON.stringify([...done])); } catch { /* private mode: progress is not kept */ }
  paintDone();
});
paintDone();

// Wide tables, code and diagrams scroll sideways on a phone: keyboard users must be able to reach them.
const focusable = () => document.querySelectorAll('table, pre, .stage').forEach(e => { e.tabIndex = 0; });
new MutationObserver(focusable).observe(document.body, { childList: true, subtree: true });
focusable();
