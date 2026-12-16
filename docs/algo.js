// Algorithm labs. Everything runs in the browser: <div data-algo="name"></div>.
(() => {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const slider = (parent, label, min, max, value, onInput) => {
    const wrap = el('label', 'ctl'), name = el('span'), input = el('input');
    Object.assign(input, { type: 'range', min, max, value });
    const show = () => { name.textContent = `${label}: ${input.value}`; };
    input.oninput = () => { show(); onInput(); };
    show(); wrap.append(name, input); parent.append(wrap);
    return () => Number(input.value);
  };
  const button = (parent, label, fn, cls) => { const b = el('button', cls, label); b.type = 'button'; b.onclick = fn; parent.append(b); return b; };
  const panel = root => { const c = el('div', 'controls'), out = el('div', 'viz'), say = el('div', 'card say'); root.append(c, out, say); return { c, out, say }; };
  // FNV-1a with an extra mix step, so short similar keys spread well.
  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); return (h ^ (h >>> 13)) >>> 0; };
  // A small seeded generator, so every visitor sees the same data.
  const rand = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const box = (title, items, cls) => { const b = el('div', 'bin ' + (cls || '')); b.append(el('b', '', title)); items.forEach(i => b.append(el('span', 'blk', i))); return b; };

  const ALGOS = {
    chmod(root) {
      const { c, out, say } = panel(root);
      const who = ['sahip', 'grup', 'diğerleri'], bits = [['r', 4], ['w', 2], ['x', 1]];
      const on = [[true, true, false], [true, false, false], [false, false, false]];
      const kind = el('select'); kind.setAttribute('aria-label', 'tür'); kind.append(new Option('dosya'), new Option('klasör'));
      const me = el('select'); me.setAttribute('aria-label', 'sen kimsin'); who.forEach((w, i) => me.append(new Option(`sen: ${w}`, i)));
      kind.onchange = me.onchange = () => draw(); c.append(kind, me);
      function draw() {
        const row = el('div', 'bins');
        who.forEach((w, i) => {
          const b = box(w, [], Number(me.value) === i ? 'acc' : '');
          bits.forEach(([letter], j) => button(b, letter, () => { on[i][j] = !on[i][j]; draw(); }, on[i][j] ? 'bit' : 'bit ghost'));
          row.append(b);
        });
        out.replaceChildren(row);
        const octal = on.map(x => x.reduce((a, v, j) => a + (v ? bits[j][1] : 0), 0)).join('');
        const symbolic = on.map(x => x.map((v, j) => v ? bits[j][0] : '-').join('')).join('');
        const dir = kind.value === 'klasör', [r, w, x] = on[Number(me.value)];
        const can = (dir ? [[r, 'adları listele'], [x, 'içine gir'], [w && x, 'dosya ekle / sil']] : [[r, 'oku'], [w, 'değiştir'], [x, 'çalıştır']]).map(([ok, t]) => `${ok ? '✓' : '✗'} ${t}`);
        say.textContent = `chmod ${octal}  (${dir ? 'd' : '-'}${symbolic}). ${who[Number(me.value)]} olarak: ${can.join(', ')}.`;
      }
      draw();
    },

    sql(root) {
      const { c, out, say } = panel(root);
      const rows = [['Ankara', 'kitap', 120], ['Ankara', 'kalem', 30], ['İzmir', 'kitap', 90], ['İzmir', 'çanta', 400], ['Ankara', 'çanta', 350], ['Bursa', 'kalem', 25], ['Bursa', 'kitap', 150], ['İzmir', 'kalem', 45], ['Ankara', 'kitap', 80]];
      const min = slider(c, 'WHERE tutar >=', 0, 200, 50, () => draw());
      const group = el('select'); group.setAttribute('aria-label', 'GROUP BY'); [['GROUP BY sehir', 'sehir'], ['GROUP BY urun', 'urun'], ['gruplama yok', '']].forEach(([t, v]) => group.append(new Option(t, v))); group.onchange = () => draw(); c.append(group);
      const having = slider(c, 'HAVING count(*) >=', 1, 4, 1, () => draw());
      const limit = slider(c, 'LIMIT', 1, 9, 5, () => draw());
      function draw() {
        const key = group.value, filtered = rows.filter(r => r[2] >= min());
        let head = ['sehir', 'urun', 'tutar'], result = [...filtered].sort((a, b) => b[2] - a[2]), trail = `FROM ${rows.length} satır → WHERE ${filtered.length} satır`;
        if (key) {
          const groups = new Map();
          filtered.forEach(r => { const k = r[key === 'sehir' ? 0 : 1], g = groups.get(k) || [k, 0, 0]; g[1]++; g[2] += r[2]; groups.set(k, g); });
          const kept = [...groups.values()].filter(g => g[1] >= having());
          head = [key, 'adet', 'toplam']; result = kept.sort((a, b) => b[2] - a[2]);
          trail += ` → GROUP BY ${groups.size} grup → HAVING ${kept.length} grup`;
        }
        const shown = result.slice(0, limit());
        const query = key ? `SELECT ${key}, count(*) AS adet, sum(tutar) AS toplam\nFROM siparis\nWHERE tutar >= ${min()}\nGROUP BY ${key}\nHAVING count(*) >= ${having()}\nORDER BY toplam DESC\nLIMIT ${limit()};`
          : `SELECT sehir, urun, tutar\nFROM siparis\nWHERE tutar >= ${min()}\nORDER BY tutar DESC\nLIMIT ${limit()};`;
        out.replaceChildren(el('pre', 'out', query), table(head, shown));
        say.textContent = `${trail} → LIMIT sonrası ${shown.length} satır.`;
      }
      draw();
    },

    search(root) {
      const { c, out, say } = panel(root);
      const size = slider(c, 'Eleman sayısı', 8, 128, 32, () => reset());
      const at = slider(c, 'Aranan elemanın yeri', 1, 100, 80, () => reset());
      let step = 0, target = 0, path = [];
      button(c, 'Sonraki adım', () => { step++; draw(); });
      button(c, 'Sonuna git', () => { step = 999; draw(); }, 'ghost');
      button(c, 'Baştan', () => reset(), 'ghost');
      const reset = () => {
        const n = size(); target = Math.min(n - 1, Math.floor(at() / 100 * n)); step = 0; path = [];
        for (let lo = 0, hi = n - 1; lo <= hi;) { const mid = (lo + hi) >> 1; path.push([lo, hi, mid]); if (mid === target) break; if (mid < target) lo = mid + 1; else hi = mid - 1; }
        draw();
      };
      const strip = (title, cls) => { const wrap = el('div'), row = el('div', 'cells'); for (let i = 0; i < size(); i++) row.append(el('i', cls(i))); wrap.append(el('b', '', title), row); return wrap; };
      function draw() {
        const linear = Math.min(step, target + 1), binary = Math.min(step, path.length), last = path[binary - 1];
        out.replaceChildren(
          strip(`Doğrusal: ${linear} bakış${linear === target + 1 ? ' ✓ bulundu' : ''}`, i => i === target ? 'goal' : i < linear ? 'seen' : ''),
          strip(`İkili: ${binary} bakış${binary === path.length ? ' ✓ bulundu' : ''}`, i => i === target ? 'goal' : last && i === last[2] ? 'seen' : last && (i < last[0] || i > last[1]) ? 'gone' : ''));
        say.textContent = `${size()} eleman: doğrusal ${target + 1} bakışta, ikili ${path.length} bakışta bulur.` + (last ? ` Şu an aralık ${last[0] + 1}–${last[1] + 1}, ortası ${last[2] + 1}.` : '');
      }
      reset();
    },

    lru(root) {
      const { c, out, say } = panel(root);
      const cap = slider(c, 'Cache kapasitesi', 1, 6, 3, () => reset());
      const keys = 'ABCDEFGH'.split('');
      const wrap = el('label', 'check'), drop = el('input'); drop.type = 'checkbox'; drop.checked = true; wrap.append(drop, ' güncellemede cache’i sil'); c.append(wrap);
      let db, cache, hit, miss, note;
      const r = rand(11);
      const read = k => {
        if (cache.has(k)) { hit++; const v = cache.get(k); cache.delete(k); cache.set(k, v); note = v === db[k] ? `${k}: isabet (cache)` : `${k}: isabet ama ESKİ değer (v${v}, veritabanında v${db[k]})`; }
        else { miss++; cache.set(k, db[k]); note = `${k}: miss, veritabanından okundu`; if (cache.size > cap()) { const old = cache.keys().next().value; cache.delete(old); note += `, ${old} atıldı`; } }
      };
      const keyRow = el('div', 'bins'), actions = el('div', 'bins');
      keys.forEach(k => button(keyRow, `oku ${k}`, () => { read(k); draw(); }, 'ghost'));
      button(actions, '50 rastgele okuma', () => { for (let i = 0; i < 50; i++) read(keys[Math.floor(r() * r() * keys.length)]); draw(); });
      button(actions, 'A’yı veritabanında güncelle', () => { db.A++; if (drop.checked) cache.delete('A'); note = `A güncellendi (v${db.A})${drop.checked ? ', cache anahtarı silindi' : ', cache’e dokunulmadı'}`; draw(); }, 'ghost');
      button(actions, 'Sıfırla', () => reset(), 'ghost');
      const reset = () => { db = Object.fromEntries(keys.map(k => [k, 1])); cache = new Map(); hit = 0; miss = 0; note = 'Bir anahtar oku'; draw(); };
      function draw() {
        const list = [...cache].map(([k, v]) => `${k} v${v}`);
        out.replaceChildren(keyRow, actions, box('Cache (soldaki ilk atılacak)', list.length ? list : ['boş'], 'acc'));
        const total = hit + miss;
        say.textContent = `${note}. İsabet: ${hit}/${total}${total ? ` (%${Math.round(100 * hit / total)})` : ''}.`;
      }
      reset();
    },

    password(root) {
      const { c, out, say } = panel(root);
      const input = el('input'); input.value = 'ornek-parola'; input.setAttribute('aria-label', 'örnek parola'); c.append(input);
      const wrap = el('label', 'check'), salted = el('input'); salted.type = 'checkbox'; wrap.append(salted, ' kullanıcıya özel salt'); c.append(wrap);
      const rounds = el('select'); rounds.setAttribute('aria-label', 'tur sayısı'); [1, 1000, 100000, 600000].forEach(n => rounds.append(new Option(`PBKDF2, ${n.toLocaleString('tr')} tur`, n))); c.append(rounds);
      const salts = [crypto.getRandomValues(new Uint8Array(16)), crypto.getRandomValues(new Uint8Array(16))];
      const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
      let run = 0;
      async function draw() {
        const mine = ++run;
        if (!crypto.subtle) { say.textContent = 'Bu deney https üzerinden çalışır.'; return; }
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(input.value), 'PBKDF2', false, ['deriveBits']);
        const derive = salt => crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: Number(rounds.value) }, key, 256);
        const start = performance.now();
        const results = [await derive(salted.checked ? salts[0] : new Uint8Array(16)), await derive(salted.checked ? salts[1] : new Uint8Array(16))];
        if (mine !== run) return;
        const ms = (performance.now() - start) / 2;
        out.replaceChildren(...results.map((res, i) => box(`Kullanıcı ${i + 1} (aynı parola)`, [hex(res).slice(0, 32) + '…'], salted.checked ? 'acc' : '')));
        say.textContent = (salted.checked ? 'Salt ile iki kayıt farklı görünür. ' : 'Salt yok: iki kayıt aynı, biri kırılırsa diğeri de kırılır. ') + `Bir özet bu cihazda ${ms < 1 ? '1 ms’den kısa' : `yaklaşık ${ms.toFixed(ms < 10 ? 2 : 0)} ms`} sürdü; deneme yapan saldırgan da her aday için bu işi yapmak zorunda.`;
      }
      input.oninput = salted.onchange = rounds.onchange = () => draw();
      draw();
    },

    hashing(root) {
      const { c, out, say } = panel(root);
      const keys = Array.from({ length: 1000 }, (_, i) => 'blok-' + i);
      const nodes = slider(c, 'Düğüm sayısı', 2, 8, 4, () => draw());
      const virtual = slider(c, 'Düğüm başına sanal nokta', 1, 100, 50, () => draw());
      const ring = (n, v) => Array.from({ length: n * v }, (_, i) => [hash(`dugum${Math.floor(i / v)}#${i % v}`), Math.floor(i / v)]).sort((a, b) => a[0] - b[0]);
      const owner = (r, key) => { const h = hash(key); return (r.find(p => p[0] >= h) || r[0])[1]; };
      function draw() {
        const n = nodes(), now = ring(n, virtual()), next = ring(n + 1, virtual());
        const load = Array(n).fill(0); let moved = 0, movedMod = 0;
        keys.forEach(k => { const o = owner(now, k); load[o]++; if (owner(next, k) !== o) moved++; if (hash(k) % n !== hash(k) % (n + 1)) movedMod++; });
        out.replaceChildren(...load.map((l, i) => { const row = el('div', 'bar'); const fill = el('i'); fill.style.width = `${100 * l / Math.max(...load)}%`; row.append(el('span', '', `düğüm ${i + 1}`), fill, el('span', '', l)); return row; }));
        say.textContent = `1000 anahtar. Bir düğüm eklersen: consistent hashing ${moved} anahtarı taşır, "hash % n" ${movedMod} anahtarı taşır.`;
      }
      draw();
    },

    mapreduce(root) {
      const { c, out, say } = panel(root);
      const input = el('textarea'); input.rows = 3; input.setAttribute('aria-label', 'girdi metni');
      input.value = 'ali veli ali\nveri veri veri akar\nveli veri okur';
      input.oninput = () => draw(); c.append(input);
      const reducers = slider(c, 'Reducer sayısı', 1, 4, 2, () => draw());
      function draw() {
        const lines = input.value.split('\n').filter(l => l.trim()), r = reducers();
        const parts = Array.from({ length: r }, () => ({}));
        const maps = lines.map((l, i) => { const words = l.toLowerCase().split(/\s+/).filter(Boolean); words.forEach(w => { const p = parts[hash(w) % r]; p[w] = (p[w] || 0) + 1; }); return box(`Map ${i + 1}`, words.map(w => `${w},1`)); });
        const reds = parts.map((p, i) => box(`Reducer ${i + 1}`, Object.entries(p).map(([w, n]) => `${w}: ${n}`), 'acc'));
        const top = el('div', 'bins'), bottom = el('div', 'bins'); top.append(...maps); bottom.append(...reds);
        out.replaceChildren(top, el('div', 'arrow', '↓ shuffle: aynı kelime aynı reducer’a'), bottom);
        const load = parts.map(p => Object.values(p).reduce((a, b) => a + b, 0));
        say.textContent = `Reducer yükleri: ${load.join(' / ')}. Sık geçen tek bir kelime bir reducer’ı ağırlaştırır (skew); reducer eklemek bunu çözmez.`;
      }
      draw();
    },

    partition(root) {
      const { c, out, say } = panel(root);
      const parts = slider(c, 'Partition', 1, 8, 3, () => draw());
      const consumers = slider(c, 'Consumer', 1, 8, 2, () => draw());
      const key = el('input'); key.value = 'musteri-42'; key.setAttribute('aria-label', 'mesaj anahtarı'); key.oninput = () => draw(); c.append(key);
      function draw() {
        const p = parts(), n = consumers(), owned = Array.from({ length: n }, () => []);
        for (let i = 0; i < p; i++) owned[i % n].push('P' + i);
        const row = el('div', 'bins'); row.append(...owned.map((o, i) => box(`consumer ${i + 1}`, o.length ? o : ['boşta'], o.length ? 'acc' : 'idle')));
        out.replaceChildren(row);
        const target = hash(key.value) % p;
        say.textContent = `"${key.value}" anahtarlı her mesaj P${target} partition’ına gider, sırası korunur. ` + (n > p ? `${n - p} consumer boşta: paralellik en fazla partition sayısı kadar.` : 'Her partition’ı grupta tek consumer okur.');
      }
      draw();
    },

    dag(root) {
      const { c, out, say } = panel(root);
      const deps = { indir: [], dogrula: ['indir'], temizle: ['dogrula'], istatistik: ['dogrula'], yukle: ['temizle'], rapor: ['yukle', 'istatistik'] };
      const failed = new Set();
      const slots = slider(c, 'Aynı anda görev', 1, 3, 2, () => draw());
      function draw() {
        const done = new Set(), blocked = new Set(), waves = [];
        const names = Object.keys(deps);
        for (;;) {
          names.forEach(t => { if (deps[t].some(d => failed.has(d) || blocked.has(d))) blocked.add(t); });
          const wave = names.filter(t => !done.has(t) && !blocked.has(t) && deps[t].every(d => done.has(d) && !failed.has(d))).slice(0, slots());
          if (!wave.length) break;
          waves.push(wave); wave.forEach(t => done.add(t));
        }
        const row = el('div', 'bins');
        names.forEach(t => {
          const state = blocked.has(t) ? 'upstream_failed' : failed.has(t) ? 'failed' : 'success';
          const b = button(row, '', () => { failed.has(t) ? failed.delete(t) : failed.add(t); draw(); }, 'node' + (state === 'success' ? '' : ' dead'));
          b.append(el('b', '', t), el('br'), el('small', '', deps[t].length ? '← ' + deps[t].join(', ') : 'başlangıç'), el('br'), el('small', '', state));
        });
        out.replaceChildren(row);
        say.textContent = 'Sıra: ' + waves.map((w, i) => `${i + 1}) ${w.join(' + ')}`).join('  ') + '. Bir göreve tıkla: başarısız olursa ona bağlı olanlar başlamaz, bağımsız dal çalışır.';
      }
      draw();
    },

    ivf(root) {
      const { c, out, say } = panel(root);
      const r = rand(7), pts = Array.from({ length: 240 }, () => [r() * 600, r() * 340]);
      const lists = slider(c, 'Küme (nlist)', 2, 24, 12, () => build());
      const probe = slider(c, 'Bakılan küme (nprobe)', 1, 24, 2, () => draw());
      const canvas = el('canvas'); canvas.width = 600; canvas.height = 340; canvas.setAttribute('aria-label', 'noktalar: tıklayarak sorgu yerini seç'); out.append(canvas);
      let centers = [], member = [], query = [300, 170];
      const d = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      const nearest = (p, list) => list.map((q, i) => [d(p, q), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      function build() {
        centers = pts.slice(0, lists()).map(p => [...p]);
        for (let it = 0; it < 8; it++) {   // k-means
          member = pts.map(p => nearest(p, centers)[0]);
          centers = centers.map((old, i) => { const m = pts.filter((_, j) => member[j] === i); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : old; });
        }
        member = pts.map(p => nearest(p, centers)[0]);
        draw();
      }
      function draw() {
        const g = canvas.getContext('2d'), css = n => getComputedStyle(document.documentElement).getPropertyValue(n);
        const chosen = new Set(nearest(query, centers).slice(0, probe()));
        const seen = pts.map((_, i) => i).filter(i => chosen.has(member[i]));
        const exact = nearest(query, pts).slice(0, 10), found = nearest(query, seen.map(i => pts[i])).slice(0, 10).map(i => seen[i]);
        const hit = exact.filter(i => found.includes(i)).length;
        const dot = (p, color, size) => { g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], size, 0, 7); g.fill(); };
        g.clearRect(0, 0, 600, 340);
        pts.forEach((p, i) => dot(p, chosen.has(member[i]) ? css('--acc') : css('--line'), 3.5));
        exact.forEach(i => { g.strokeStyle = found.includes(i) ? css('--ink') : css('--bad'); g.lineWidth = 2; g.beginPath(); g.arc(pts[i][0], pts[i][1], 7, 0, 7); g.stroke(); });
        centers.forEach(p => { g.fillStyle = css('--mut'); g.fillRect(p[0] - 3, p[1] - 3, 6, 6); });
        dot(query, css('--warn'), 7);
        say.textContent = `recall@10 = ${hit}/10. ${seen.length} / ${pts.length} nokta karşılaştırıldı. Kırmızı halka: kaçan gerçek komşu. Sorgu yerini değiştirmek için çizime tıkla.`;
      }
      canvas.onclick = e => { const b = canvas.getBoundingClientRect(); query = [(e.clientX - b.left) * 600 / b.width, (e.clientY - b.top) * 340 / b.height]; draw(); };
      build();
    },

    batching(root) {
      const { c, out, say } = panel(root);
      const lengths = [12, 3, 4, 2, 10, 3, 2, 5, 3, 9, 2, 4];
      const slots = slider(c, 'Aynı anda istek', 1, 6, 4, () => draw());
      const run = continuous => {
        const lanes = Array.from({ length: slots() }, () => []), queue = lengths.map((n, i) => [n, i]);
        const free = lanes.map(() => 0);
        while (queue.length) {
          if (continuous) { const s = free.indexOf(Math.min(...free)), [n, i] = queue.shift(); lanes[s].push([free[s], n, i]); free[s] += n; }
          else { const t = Math.max(...free), group = queue.splice(0, slots()); group.forEach(([n, i], s) => { lanes[s].push([t, n, i]); }); free.fill(t + Math.max(...group.map(g => g[0]))); }
        }
        return { lanes, total: Math.max(...free) };
      };
      function draw() {
        const a = run(false), b = run(true), scale = 100 / Math.max(a.total, b.total);
        const chart = (title, res) => {
          const wrap = el('div'); wrap.append(el('b', '', `${title}: ${res.total} adım`));
          res.lanes.forEach(l => { const row = el('div', 'lane'); l.forEach(([start, n, i]) => { const s = el('i', '', i + 1); s.style.left = `${start * scale}%`; s.style.width = `${n * scale}%`; row.append(s); }); wrap.append(row); });
          return wrap;
        };
        out.replaceChildren(chart('Sabit batch', a), chart('Continuous batching', b));
        const work = lengths.reduce((x, y) => x + y, 0), use = r => Math.round(100 * work / (r.total * slots()));
        say.textContent = `12 istek. Yer kullanımı: sabit %${use(a)}, continuous %${use(b)}. Sabit batch en uzun isteği bekler; continuous biten isteğin yerine hemen yenisini alır.`;
      }
      draw();
    },

    bucket(root) {
      const { c, out, say } = panel(root);
      const cap = slider(c, 'Kova kapasitesi', 1, 20, 8, () => { tokens = Math.min(tokens, cap()); draw(); });
      const rate = slider(c, 'Saniyede dolan', 1, 10, 2, () => draw());
      let tokens = 8, ok = 0, no = 0, last = performance.now();
      const fill = () => { const now = performance.now(); tokens = Math.min(cap(), tokens + (now - last) / 1000 * rate()); last = now; };
      const send = n => { fill(); for (let i = 0; i < n; i++) if (tokens >= 1) { tokens--; ok++; } else no++; draw(); };
      button(c, '1 istek', () => send(1)); button(c, '10 istek birden', () => send(10), 'ghost');
      function draw() {
        out.replaceChildren(box(`Kovada ${Math.floor(tokens)} jeton`, Array(Math.floor(tokens)).fill('●'), 'acc'));
        say.textContent = `Kabul: ${ok}, reddedilen (429): ${no}. Kapasite ani patlamayı, dolum hızı uzun vadeli ortalamayı sınırlar.`;
      }
      setInterval(() => { fill(); draw(); }, 500);
      draw();
    },

    breaker(root) {
      const { c, out, say } = panel(root);
      const limit = slider(c, 'Devreyi açan ardışık hata', 1, 5, 3, () => draw());
      let healthy = true, state = 'closed', fails = 0, wait = 0, log = [];
      const send = () => {
        let line;
        if (state === 'open' && --wait > 0) line = 'yedek (ana servise gidilmedi)';
        else {
          if (state === 'open') state = 'half-open';
          if (healthy) { fails = 0; state = 'closed'; line = 'ana servis cevapladı'; }
          else { fails++; line = 'ana servis hata verdi → yedek'; if (state === 'half-open' || fails >= limit()) { state = 'open'; wait = 4; } }
        }
        log = [line, ...log].slice(0, 6); draw();
      };
      button(c, 'İstek gönder', send);
      const toggle = button(c, '', () => { healthy = !healthy; draw(); }, 'ghost');
      function draw() {
        toggle.textContent = healthy ? 'Ana servisi boz' : 'Ana servisi düzelt';
        const row = el('div', 'bins');
        [['closed', 'istekler ana servise'], ['open', 'hepsi yedeğe'], ['half-open', 'bir deneme isteği']].forEach(([s, t]) => row.append(box(s, [t], s === state ? 'acc' : 'idle')));
        out.replaceChildren(row, ...log.map((l, i) => el('div', i ? 'line old' : 'line', l)));
        say.textContent = state === 'open' ? 'Devre açık: bozuk servise istek yığılmaz, kullanıcı beklemez. Birkaç istek sonra bir deneme yapılır.' : `Durum: ${state}. Ardışık hata: ${fails}.`;
      }
      draw();
    },

    rolling(root) {
      const { c, out, say } = panel(root);
      const replicas = slider(c, 'Pod (replicas)', 1, 8, 4, () => reset());
      const surge = slider(c, 'maxSurge', 0, 4, 1, () => reset());
      const down = slider(c, 'maxUnavailable', 0, 4, 0, () => reset());
      let pods = [];
      button(c, 'Sonraki adım', () => step());
      button(c, 'Baştan', () => reset(), 'ghost');
      const step = () => {
        const n = replicas();
        pods.forEach(p => { if (p.v === 2) p.ready = true; });
        let ready = pods.filter(p => p.ready).length;
        for (let i = pods.length - 1; i >= 0; i--) if (pods[i].v === 1 && ready > n - down()) { pods.splice(i, 1); ready--; }
        let fresh = pods.filter(p => p.v === 2).length;
        while (fresh < n && pods.length < n + surge()) { pods.push({ v: 2, ready: false }); fresh++; }
        draw();
      };
      const reset = () => { pods = Array.from({ length: replicas() }, () => ({ v: 1, ready: true })); draw(); };
      function draw() {
        const row = el('div', 'bins'); row.append(...pods.map(p => box(`v${p.v}`, [p.ready ? 'hazır' : 'açılıyor'], p.ready ? 'acc' : 'idle')));
        out.replaceChildren(row);
        const done = pods.length === replicas() && pods.every(p => p.v === 2 && p.ready);
        say.textContent = surge() + down() === 0 ? 'İkisi birden 0 olamaz: güncelleme hiç ilerleyemez (Kubernetes bunu reddeder).' : done ? 'Güncelleme bitti.' : `Hazır pod: ${pods.filter(p => p.ready).length}. En az ${Math.max(0, replicas() - down())} hazır kalmalı, en fazla ${replicas() + surge()} pod olabilir.`;
      }
      reset();
    },

    budget(root) {
      const { c, out, say } = panel(root);
      const slos = [99, 99.5, 99.9, 99.95, 99.99];
      const select = el('select'); select.setAttribute('aria-label', 'SLO'); slos.forEach(s => select.append(new Option(`SLO %${s}`, s))); select.value = 99.9; select.onchange = () => draw(); c.append(select);
      const spent = slider(c, 'Bu ayki kesinti (dakika)', 0, 120, 20, () => draw());
      function draw() {
        const total = (100 - Number(select.value)) / 100 * 30 * 24 * 60, left = total - spent();
        const row = el('div', 'bar'), fill = el('i'); fill.style.width = `${Math.min(100, 100 * spent() / total)}%`; if (left < 0) fill.className = 'over';
        row.append(el('span', '', 'harcanan'), fill, el('span', '', `%${Math.round(100 * spent() / total)}`));
        out.replaceChildren(row);
        say.textContent = `30 günde hata bütçesi ${total.toFixed(1)} dakika. ` + (left < 0 ? `Bütçe ${(-left).toFixed(1)} dakika aşıldı: yeni sürümü durdur, kararlılığa çalış.` : `${left.toFixed(1)} dakika kaldı: yayın yapılabilir.`);
      }
      draw();
    },
  };

  const table = (head, data) => { const t = el('table'), body = el('tbody'); [head, ...data].forEach((r, i) => { const tr = el('tr'); r.forEach(v => tr.append(el(i || v === '' ? 'td' : 'th', '', v))); body.append(tr); }); t.append(body); return t; };
  // Track lab files (lab-<track>.js) add their labs to ALGOS; mount after all of them have loaded.
  window.LAB = { ALGOS, el, slider, button, panel, box, table, hash, rand };
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-algo]').forEach(root => ALGOS[root.dataset.algo](root)));
})();
